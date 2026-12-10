import { randomUUID } from 'node:crypto';
import { notificationMessage, notificationType } from '../../../shared/whatsapp-notifications.mjs';
import { createCloudTransport } from './whatsapp-cloud.js';
import { notificationCrypto } from './whatsapp-preferences.js';

export async function enqueueWhatsApp(run, id, seeker, event, params) {
  const match=notificationType(event,params);
  if (!match || !Number.isInteger(params.applicationId)) return;
  await run(`INSERT INTO inclusive_jobs.whatsapp_outbox
    (notification_id,seeker_id,application_id,consent_id,category,event_type)
    SELECT $1,p.seeker_id,a.id,p.consent_id,$4,$5 FROM inclusive_jobs.whatsapp_preferences p
    JOIN inclusive_jobs.applications a ON a.seeker_id=p.seeker_id AND a.id=$3
    WHERE p.seeker_id=$2 AND p.verified_at IS NOT NULL AND p.enabled_at IS NOT NULL AND $4=ANY(p.categories)
    ON CONFLICT (notification_id) DO NOTHING`,[id,seeker,params.applicationId,match.category,match.type]);
}

export function createWhatsAppOutbox(db, config, transport=createCloudTransport(config)) {
  const crypto=notificationCrypto(config.notificationKey);

  async function claim() {
    const token=randomUUID();
    const {rows:[row]}=await db.query(`WITH candidate AS (
      SELECT notification_id FROM inclusive_jobs.whatsapp_outbox
      WHERE status='pending' AND available_at<=now() ORDER BY available_at,notification_id
      LIMIT 1 FOR UPDATE SKIP LOCKED
    ) UPDATE inclusive_jobs.whatsapp_outbox o SET status='sending',attempts=attempts+1,
      updated_at=now(),attempt_token=$1 FROM candidate WHERE o.notification_id=candidate.notification_id
      RETURNING o.*`,[token]);
    return row;
  }

  async function deliver(row) {
    await db.transaction(async run=>{
      // Serialize this send with changes to phone ownership or consent. The claim is already durable.
      const {rows:[pref]}=await run(`SELECT p.phone_ciphertext,p.language FROM inclusive_jobs.whatsapp_preferences p
        JOIN inclusive_jobs.users u ON u.id=p.seeker_id
        WHERE p.seeker_id=$1 AND p.consent_id=$2 AND p.enabled_at IS NOT NULL AND p.verified_at IS NOT NULL
          AND $3=ANY(p.categories) AND u.account_status='active' FOR UPDATE OF p`,[row.seeker_id,row.consent_id,row.category]);
      if (!pref) {
        await run(`UPDATE inclusive_jobs.whatsapp_outbox SET status='cancelled',updated_at=now()
          WHERE notification_id=$1 AND status='sending'`,[row.notification_id]);
        return;
      }
      let receipt;
      try {
        const message=notificationMessage(row.event_type,pref.language,row.application_id);
        receipt=await transport.sendTemplate(crypto.open(pref.phone_ciphertext),message,row.attempt_token);
      } catch (error) {
        const retry=error.retryable===true && row.attempts<3;
        await run(`UPDATE inclusive_jobs.whatsapp_outbox SET status=$2,updated_at=now(),
          available_at=now()+make_interval(secs=>$3)
          WHERE notification_id=$1 AND status='sending'`,[row.notification_id,retry?'pending':'failed',60*row.attempts]);
        return;
      }
      await run(`UPDATE inclusive_jobs.whatsapp_outbox SET provider_message_id=$2,
        status=CASE WHEN status='sending' THEN 'sent' ELSE status END,updated_at=now()
        WHERE notification_id=$1 AND attempt_token=$3 AND status IN ('sending','sent','delivered','failed')`,
      [row.notification_id,receipt,row.attempt_token]);
    });
  }

  async function drain(limit=8) {
    if (!config.notificationsEnabled) return 0;
    // A crash or ambiguous response must not resubmit an already accepted message.
    await db.query(`UPDATE inclusive_jobs.whatsapp_outbox SET status='failed',updated_at=now()
      WHERE status='sending' AND updated_at<now()-interval '2 minutes'`);
    await db.query(`UPDATE inclusive_jobs.whatsapp_outbox SET status='cancelled',updated_at=now()
      WHERE status='pending' AND available_at<now()-interval '1 day'`);
    let sent=0;
    for (;sent<limit;sent++){
      const row=await claim();
      if (!row) break;
      await deliver(row);
    }
    return sent;
  }
  return {drain};
}

export async function recordWhatsAppReceipt(run, receipt) {
  const status=receipt.status==='read' ? 'delivered' : receipt.status;
  await run(`UPDATE inclusive_jobs.whatsapp_outbox SET
    provider_message_id=COALESCE(provider_message_id,$1),status=$3,updated_at=now()
    WHERE status IN ('sending','sent','failed')
      AND (provider_message_id=$1 OR (attempt_token=$2::uuid AND provider_message_id IS NULL))
      AND (status<>'failed' OR $3='delivered')`,[receipt.id,receipt.token,status]);
}
