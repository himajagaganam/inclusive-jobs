import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

function publicBase(value) {
  try {
    const url = new URL(value);
    return url.protocol==='https:' && !url.username && !url.password && url.pathname==='/' && !url.search && !url.hash
      ? url.origin : null;
  } catch { return null; }
}

export function whatsappConfig(environment = process.env) {
  const requested = environment.WHATSAPP_ENABLED === 'true';
  const base = publicBase(environment.PUBLIC_APP_URL);
  const digits = (environment.WHATSAPP_SUPPORT_NUMBER ?? '').trim().replace(/^\+/u,'');
  const supportNumber = /^[1-9]\d{7,14}$/u.test(digits) ? digits : null;
  const phoneId = environment.WHATSAPP_PHONE_NUMBER_ID ?? '';
  const version = environment.WHATSAPP_API_VERSION ?? '';
  const accessToken = environment.WHATSAPP_ACCESS_TOKEN?.trim();
  const verifyToken = environment.WHATSAPP_VERIFY_TOKEN?.trim();
  const appSecret = environment.WHATSAPP_APP_SECRET?.trim();
  const enabled = Boolean(requested && base && accessToken && verifyToken && appSecret
    && /^\d{1,25}$/u.test(phoneId) && /^v[1-9][0-9]{0,2}\.0$/u.test(version));
  return { requested, enabled, supportNumber, base, phoneId, version, accessToken, verifyToken, appSecret };
}

const digest = value => createHash('sha256').update(value).digest();
export function verifyToken(actual, expected) {
  return typeof actual==='string' && actual.length<=512 && Boolean(expected)
    && timingSafeEqual(digest(actual),digest(expected));
}

export function verifySignature(bytes, header, secret) {
  if (!Buffer.isBuffer(bytes) || !/^sha256=[a-f0-9]{64}$/iu.test(header ?? '') || !secret) return false;
  return timingSafeEqual(Buffer.from(header.slice(7),'hex'),createHmac('sha256',secret).update(bytes).digest());
}

export function parseMessages(value, phoneId, now = Date.now()) {
  const results = [];
  if (value?.object!=='whatsapp_business_account' || !Array.isArray(value.entry)) return results;
  for (const entry of value.entry) {
    if (!Array.isArray(entry?.changes)) continue;
    for (const change of entry.changes) {
      const event = change?.value;
      if (change?.field!=='messages' || event?.messaging_product!=='whatsapp'
          || event.metadata?.phone_number_id!==phoneId || !Array.isArray(event.messages)) continue;
      for (const message of event.messages) {
        if (typeof message?.id!=='string' || !/^wamid\.[\w+=/-]{1,240}$/u.test(message.id)
            || typeof message.from!=='string' || !/^[1-9]\d{7,14}$/u.test(message.from)
            || typeof message.timestamp!=='string' || !/^\d{10}$/u.test(message.timestamp)) continue;
        const age = now - Number(message.timestamp)*1000;
        if (age < -60000 || age >= 23*3600000 + 59*60000) continue;
        const text = message.type==='text' && typeof message.text?.body==='string' ? message.text.body : null;
        results.push({ id:message.id, sender:message.from, text, timestamp:Number(message.timestamp)*1000 });
      }
    }
  }
  return results;
}

export function createCloudTransport(config, fetchApi = fetch) {
  const url = `https://graph.facebook.com/${config.version}/${config.phoneId}/messages`;
  return {
    async send(recipient, response) {
      const body = [...response.lines,...response.links.map(({label,href})=>label+': '+href)].join('\n');
      const result = await fetchApi(url,{
        method:'POST',redirect:'error',signal:AbortSignal.timeout(6000),
        headers:{ Authorization:'Bearer '+config.accessToken,'Content-Type':'application/json' },
        body:JSON.stringify({ messaging_product:'whatsapp', to:recipient, type:'text',
          text:{ preview_url:false, body:body.slice(0,4096) } }),
      });
      if (!result.ok) throw new Error('Messaging transport failed.');
    },
  };
}

export function createCloudProcessor(db, config, converseInTransaction, transport) {
  const key = (kind,value) => createHmac('sha256',config.appSecret).update(kind+':'+value).digest('hex');
  return async function process(messages) {
    if (!messages.length) return true;
    await db.query(`DELETE FROM inclusive_jobs.whatsapp_sessions WHERE expires_at<=now()`);
    await db.query(`DELETE FROM inclusive_jobs.whatsapp_deliveries WHERE expires_at<=now()`);
    let okay = true;
    for (const message of messages) {
      const sender = key('sender',message.sender);
      const delivery = key('message',message.id);
      const response = await db.transaction(async run => {
        const { rowCount } = await run(`INSERT INTO inclusive_jobs.whatsapp_deliveries (delivery_hash)
          VALUES ($1) ON CONFLICT DO NOTHING`,[delivery]);
        if (!rowCount) return null;
        await run(`INSERT INTO inclusive_jobs.whatsapp_sessions (sender_hash)
          VALUES ($1) ON CONFLICT DO NOTHING`,[sender]);
        const { rows:[row] } = await run(`SELECT state, expires_at FROM inclusive_jobs.whatsapp_sessions
          WHERE sender_hash=$1 FOR UPDATE`,[sender]);
        const previous = Date.parse(row.expires_at)>Date.now() ? row.state : null;
        const current = await converseInTransaction(run,previous,message.text,{unsupported:message.text===null});
        await run(`UPDATE inclusive_jobs.whatsapp_sessions SET state=$2, expires_at=now()+interval '30 minutes'
          WHERE sender_hash=$1`,[sender,current.state]);
        return current.response;
      });
      // Commit the claim before sending. A retry must not send a possible duplicate.
      if (response && Date.now()-message.timestamp<24*3600000) {
        try { await transport.send(message.sender,response); } catch { okay = false; }
      }
    }
    return okay;
  };
}
