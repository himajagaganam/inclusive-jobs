import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
import { allowedFields, check } from '../utils/dashboard-validation.js';
import { localeRegistry } from '../../../shared/locales.mjs';
import { notificationCategories } from '../../../shared/whatsapp-notifications.mjs';

export function normalizePhone(value) {
  check(typeof value==='string' && value.length<=32,'Enter an international WhatsApp number.');
  const cleaned=value.trim().replace(/[ ()-]/gu,'');
  check(/^\+[1-9]\d{7,14}$/u.test(cleaned),'Enter an international WhatsApp number.');
  return cleaned.slice(1);
}

export function notificationCrypto(secret) {
  const key=Buffer.from(secret ?? '', 'hex');
  return {
    hash: phone=>createHmac('sha256',key).update('whatsapp-phone:'+phone).digest('hex'),
    seal(phone){
      const iv=randomBytes(12);
      const cipher=createCipheriv('aes-256-gcm',key,iv);
      return Buffer.concat([iv,cipher.update(phone,'utf8'),cipher.final(),cipher.getAuthTag()]).toString('base64url');
    },
    open(value){
      const bytes=Buffer.from(value,'base64url');
      const decipher=createDecipheriv('aes-256-gcm',key,bytes.subarray(0,12));
      decipher.setAuthTag(bytes.subarray(-16));
      return Buffer.concat([decipher.update(bytes.subarray(12,-16)),decipher.final()]).toString('utf8');
    },
  };
}

const hashToken=token=>createHash('sha256').update(token).digest('hex');
const prefs='last_four, language, categories, verified_at, enabled_at, challenge_expires_at';
const verificationText={
  verified:['Number verified. Return to InclusiveJobs to choose whether to enable notifications.',
    'నంబరు ధృవీకరించబడింది. నోటిఫికేషన్లను ఎంచుకోవడానికి InclusiveJobs కు తిరిగి వెళ్లండి.',
    'नंबर सत्यापित हो गया। सूचनाएँ चालू करने का विकल्प चुनने के लिए InclusiveJobs पर लौटें।'],
  invalid:['This verification link is invalid or expired. Start again on InclusiveJobs.',
    'ఈ ధృవీకరణ లింక్ చెల్లదు లేదా గడువు ముగిసింది. InclusiveJobs లో మళ్లీ ప్రారంభించండి.',
    'यह सत्यापन लिंक अमान्य है या इसकी अवधि समाप्त हो गई है। InclusiveJobs पर फिर शुरू करें।'],
  stopped:['WhatsApp notifications are off. You can change this in InclusiveJobs.',
    'WhatsApp నోటిఫికేషన్లు ఆపబడ్డాయి. మీరు InclusiveJobs లో మార్చవచ్చు.',
    'WhatsApp सूचनाएँ बंद हैं। आप InclusiveJobs में इसे बदल सकते हैं।'],
};
const locales=['en-IN','te-IN','hi-IN'];
const reply=(key,language='en-IN')=>({links:[],lines:[verificationText[key][Math.max(0,locales.indexOf(language))]]});

export function createWhatsAppPreferences(db, config) {
  const crypto=notificationCrypto(config.notificationKey);
  const configured=Boolean(config.notificationsEnabled);
  async function settings(owner) {
    const [{rows:[current]},{rows:recent}]=await Promise.all([
      db.query(`SELECT ${prefs} FROM inclusive_jobs.whatsapp_preferences WHERE seeker_id=$1`,[owner]),
      db.query(`SELECT event_type,status,attempts,updated_at FROM inclusive_jobs.whatsapp_outbox
        WHERE seeker_id=$1 ORDER BY notification_id DESC LIMIT 5`,[owner]),
    ]);
    return {configured, current:current??null, recent};
  }

  async function link(owner,body) {
    check(configured,'WhatsApp notifications are not configured.',503);
    allowedFields(body,['phone','language','confirm']);
    check(body.confirm===true,'Confirm that you want to link this phone number.');
    check(Object.hasOwn(localeRegistry,body.language),'Choose a valid option.');
    const phone=normalizePhone(body.phone);
    const token=randomBytes(18).toString('base64url');
    await db.query(`INSERT INTO inclusive_jobs.whatsapp_preferences
      (seeker_id,phone_ciphertext,phone_hash,last_four,challenge_hash,challenge_expires_at,language)
      VALUES ($1,$2,$3,$4,$5,now()+interval '10 minutes',$6)
      ON CONFLICT (seeker_id) DO UPDATE SET phone_ciphertext=excluded.phone_ciphertext,phone_hash=excluded.phone_hash,
        last_four=excluded.last_four,challenge_hash=excluded.challenge_hash,challenge_expires_at=excluded.challenge_expires_at,
        verified_at=NULL,enabled_at=NULL,consent_id=NULL,language=excluded.language`,
      [owner,crypto.seal(phone),crypto.hash(phone),phone.slice(-4),hashToken(token),body.language]);
    return {verificationUrl:'https://wa.me/'+config.notificationNumber+'?text='+encodeURIComponent('LINK '+token)};
  }

  async function update(owner,body) {
    allowedFields(body,['enabled','confirm','categories','language']);
    check(typeof body.enabled==='boolean' && Array.isArray(body.categories) && body.categories.length<=4
      && body.categories.every(value=>Object.hasOwn(notificationCategories,value))
      && new Set(body.categories).size===body.categories.length && Object.hasOwn(localeRegistry,body.language));
    if (body.enabled) {
      check(configured,'WhatsApp notifications are not configured.',503);
      check(body.confirm===true && body.categories.length,'Choose notification categories and confirm your consent.');
    }
    const {rowCount}=await db.query(`UPDATE inclusive_jobs.whatsapp_preferences SET
      enabled_at=CASE WHEN $2 THEN COALESCE(enabled_at,now()) END,
      consent_id=CASE WHEN $2 THEN COALESCE(consent_id,$5) END,
      categories=$3,language=$4 WHERE seeker_id=$1 AND (NOT $2 OR verified_at IS NOT NULL)`,
      [owner,body.enabled,body.categories,body.language,randomUUID()]);
    check(rowCount,'Verify your WhatsApp number first.',409);
  }

  const unlink=owner=>db.query('DELETE FROM inclusive_jobs.whatsapp_preferences WHERE seeker_id=$1',[owner]);

  async function inbound(run,phone,text) {
    // Keep verification and STOP separate from the ordinary employment conversation.
    const word=text?.trim();
    if (/^(stop|unsubscribe|ఆపు|बंद करो|बंद)$/iu.test(word??'')) {
      if (!configured) return reply('stopped');
      const {rows:[row]}=await run(`UPDATE inclusive_jobs.whatsapp_preferences SET enabled_at=NULL,consent_id=NULL,
        challenge_hash=NULL,challenge_expires_at=NULL WHERE phone_hash=$1 RETURNING language`,[crypto.hash(phone)]);
      return reply('stopped',row?.language);
    }
    if (!/^link(?:\s|$)/iu.test(word??'')) return null;
    if (!configured || !/^link [A-Za-z0-9_-]{24}$/iu.test(word)) return reply('invalid');
    const phoneHash=crypto.hash(phone);
    await run('SELECT pg_advisory_xact_lock(hashtext($1))',[phoneHash]);
    const {rows:[row]}=await run(`UPDATE inclusive_jobs.whatsapp_preferences p SET
      verified_at=now(),challenge_hash=NULL,challenge_expires_at=NULL
      WHERE p.phone_hash=$1 AND p.challenge_hash=$2 AND p.challenge_expires_at>now()
      AND NOT EXISTS (SELECT 1 FROM inclusive_jobs.whatsapp_preferences other
        WHERE other.phone_hash=$1 AND other.verified_at IS NOT NULL AND other.seeker_id<>p.seeker_id)
      AND EXISTS (SELECT 1 FROM inclusive_jobs.users u WHERE u.id=p.seeker_id AND u.account_status='active')
      RETURNING p.language`,[phoneHash,hashToken(word.slice(5))]);
    return row ? reply('verified',row.language) : reply('invalid');
  }

  return {settings,link,update,unlink,inbound};
}
