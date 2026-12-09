import { allowedFields, check, choice, text } from '../utils/dashboard-validation.js';
import { audit } from './dashboard-jobs.js';
import { candidateSnapshot, liveApplicationJob, notification } from './recruitment-access.js';

function identifier(value) {
  check(Number.isInteger(value) && value > 0 && value <= 2147483647, 'Invalid identifier.');
  return value;
}

export function createAssistanceService(db) {
  async function verified(run, id) {
    const { rows: [ngo] } = await run(`SELECT o.id,o.name,o.owner_user_id FROM inclusive_jobs.organizations o
      JOIN inclusive_jobs.users u ON u.id=o.owner_user_id WHERE o.id=$1 AND o.owner_role='ngo'
      AND o.verification_status='verified' AND u.account_status='active'`, [id]);
    check(ngo, 'Verified NGO not found.', 404);
    return ngo;
  }

  async function available() {
    const { rows } = await db.query(`SELECT o.id,o.name,o.city FROM inclusive_jobs.organizations o
      JOIN inclusive_jobs.users u ON u.id=o.owner_user_id WHERE o.owner_role='ngo'
      AND o.verification_status='verified' AND u.account_status='active' ORDER BY o.name LIMIT 100`);
    return rows;
  }

  async function seekerList(seeker) {
    const { rows: consents } = await db.query(`SELECT c.id,c.status,c.share_profile,c.created_at,c.updated_at,o.name AS ngo
      FROM inclusive_jobs.assistance_consents c JOIN inclusive_jobs.organizations o ON o.id=c.organization_id
      WHERE c.seeker_id=$1 ORDER BY c.updated_at DESC`, [seeker]);
    const { rows: suggestions } = await db.query(`SELECT s.id, s.job_id,s.note,s.created_at,j.title,o.name AS ngo
      FROM inclusive_jobs.assistance_suggestions s JOIN inclusive_jobs.assistance_consents c ON c.id=s.consent_id
      JOIN inclusive_jobs.organizations o ON o.id=c.organization_id JOIN inclusive_jobs.users u ON u.id=o.owner_user_id
      JOIN inclusive_jobs.jobs j ON j.id=s.job_id WHERE c.seeker_id=$1 AND c.status='active'
      AND o.verification_status='verified' AND u.account_status='active'
      AND j.publication_status='published' AND j.moderation_status='visible' ORDER BY s.id DESC`, [seeker]);
    const { rows: activity } = await db.query(`SELECT a.id,a.action,a.created_at,o.name AS ngo
      FROM inclusive_jobs.audit_logs a JOIN inclusive_jobs.assistance_consents c ON c.id=a.entity_id
      JOIN inclusive_jobs.organizations o ON o.id=c.organization_id WHERE a.entity_type='consent'
      AND c.seeker_id=$1 ORDER BY a.id DESC LIMIT 100`, [seeker]);
    return { consents,suggestions,activity };
  }

  async function request(seeker, body) {
    allowedFields(body,['organization_id']);
    const id = identifier(body.organization_id);
    await db.transaction(async run => {
      const ngo = await verified(run,id);
      const { rows: [record] } = await run(`INSERT INTO inclusive_jobs.assistance_consents (seeker_id,organization_id)
        VALUES ($1,$2) ON CONFLICT (seeker_id,organization_id) DO UPDATE
        SET status='pending',share_profile=false,updated_at=now() WHERE assistance_consents.status='revoked' RETURNING id`, [seeker,id]);
      check(record, 'An assistance relationship already exists.', 409);
      await audit(run,seeker,'assistance_requested','consent',record.id);
      await notification(run,ngo.owner_user_id,'assistance_requested');
    });
  }

  async function decide(seeker,id,body) {
    allowedFields(body,['decision','share_profile','confirm']);
    check(body.confirm === true, 'Confirm your consent decision.');
    const grant = choice(body.decision,['grant','revoke']) === 'grant';
    check(body.share_profile === undefined || typeof body.share_profile === 'boolean');
    await db.transaction(async run => {
      const { rows: [consent] } = await run('SELECT organization_id,status FROM inclusive_jobs.assistance_consents WHERE id=$1 AND seeker_id=$2 FOR UPDATE', [id,seeker]);
      check(consent, 'Assistance relationship not found.', 404);
      check(grant ? consent.status === 'pending' : consent.status !== 'revoked', 'That consent change is not allowed.', 409);
      if (grant) await verified(run,consent.organization_id);
      await run('UPDATE inclusive_jobs.assistance_consents SET status=$2,share_profile=$3,updated_at=now() WHERE id=$1',
        [id,grant?'active':'revoked',grant && body.share_profile === true]);
      await audit(run,seeker,grant?'assistance_granted':'assistance_revoked','consent',id);
    });
  }

  async function ngoList(owner) {
    const { rows } = await db.query(`SELECT c.id,c.share_profile,c.updated_at FROM inclusive_jobs.assistance_consents c
      JOIN inclusive_jobs.organizations o ON o.id=c.organization_id WHERE o.owner_user_id=$1
      AND o.owner_role='ngo' AND o.verification_status='verified' AND c.status='active' ORDER BY c.updated_at DESC`, [owner]);
    return rows;
  }

  async function ngoConsent(run,owner,id,lock=false) {
    const { rows: [record] } = await run(`SELECT c.id,c.seeker_id,c.share_profile FROM inclusive_jobs.assistance_consents c
      JOIN inclusive_jobs.organizations o ON o.id=c.organization_id WHERE c.id=$1 AND o.owner_user_id=$2
      AND o.owner_role='ngo' AND o.verification_status='verified' AND c.status='active' ${lock ? 'FOR UPDATE OF c' : ''}`, [id,owner]);
    check(record, 'Assistance relationship not found.', 404);
    return record;
  }

  async function ngoProfile(owner, id) {
    return db.transaction(async run => {
      const record = await ngoConsent(run,owner,id,true);
      check(record.share_profile, 'Profile sharing was not granted.', 403);
      return candidateSnapshot(run,record.seeker_id);
    });
  }

  async function suggest(owner,id,body) {
    allowedFields(body,['job_id','note']);
    const jobId = identifier(body.job_id);
    const note = text(body.note,1200);
    return db.transaction(async run => {
      const record = await ngoConsent(run,owner,id,true);
      await liveApplicationJob(run,jobId);
      const { rows: [suggestion] } = await run(`INSERT INTO inclusive_jobs.assistance_suggestions (consent_id,job_id,note)
        VALUES ($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id`, [id,jobId,note]);
      check(suggestion, 'This job was already suggested.', 409);
      await audit(run,owner,'assistance_suggested','consent',id);
      await notification(run,record.seeker_id,'assistance_suggested',{ jobId });
    });
  }

  async function confirmSuggestion(run,seeker,jobId,id) {
    const { rows: [item] } = await run(`SELECT c.id FROM inclusive_jobs.assistance_suggestions s
      JOIN inclusive_jobs.assistance_consents c ON c.id=s.consent_id JOIN inclusive_jobs.organizations o ON o.id=c.organization_id
      JOIN inclusive_jobs.users u ON u.id=o.owner_user_id WHERE s.id=$1 AND s.job_id=$2 AND c.seeker_id=$3 AND c.status='active'
      AND o.owner_role='ngo' AND o.verification_status='verified' AND u.account_status='active' FOR UPDATE OF c`, [identifier(id),jobId,seeker]);
    check(item, 'This suggestion is no longer authorized.', 409);
    return item.id;
  }

  return { available,seekerList,request,decide,ngoList,ngoProfile,suggest,confirmSuggestion };
}
