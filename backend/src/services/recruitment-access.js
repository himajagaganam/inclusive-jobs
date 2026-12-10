import { createHash, randomUUID } from 'node:crypto';
import { check } from '../utils/dashboard-validation.js';
import { recruitmentEvents } from '../../../shared/recruitment.mjs';
import { publicLocation } from './public-job-location.js';
import { audit } from './dashboard-jobs.js';
import { enqueueWhatsApp } from './whatsapp-outbox.js';

export const providerRoles = ['employer', 'ngo'];
export const finalStatuses = ['withdrawn','rejected','offer_accepted','offer_declined'];
export const eligibleJob = `NOT j.is_demo AND j.publication_status='published'
  AND j.moderation_status='visible' AND j.published_at<=now()
  AND j.vacancies>0 AND j.application_deadline>statement_timestamp()
  AND o.verification_status='verified' AND owner.account_status='active'`;

const fromApplication = `FROM inclusive_jobs.applications a
  JOIN inclusive_jobs.jobs j ON j.id=a.job_id
  JOIN inclusive_jobs.organizations o ON o.id=j.organization_id`;

export async function accessApplication(run, actor, id, lock = false) {
  const owner = actor.role === 'seeker' ? 'a.seeker_id' : 'o.owner_user_id';
  const { rows: [application] } = await run(`SELECT a.*, j.title, ${publicLocation}, j.vacancies, o.name AS provider,
    o.owner_user_id AS provider_user_id ${fromApplication}
    WHERE a.id=$1 AND ${owner}=$2 ${lock ? 'FOR UPDATE OF a' : ''}`, [id, actor.id]);
  check(application, 'Application not found.', 404);
  return application;
}

export async function listApplications(run, actor, jobId = null) {
  const owner = actor.role === 'seeker' ? 'a.seeker_id' : 'o.owner_user_id';
  if (jobId) {
    const { rows } = await run(`SELECT j.id FROM inclusive_jobs.jobs j
      JOIN inclusive_jobs.organizations o ON o.id=j.organization_id WHERE j.id=$1 AND o.owner_user_id=$2`, [jobId, actor.id]);
    check(rows.length, 'Job not found', 404);
  }
  const { rows } = await run(`SELECT a.id, a.job_id, a.status, a.created_at, a.updated_at, j.title, ${publicLocation},
    o.name AS provider, a.candidate_snapshot->>'full_name' AS candidate_name
    ${fromApplication} WHERE ${owner}=$1 AND ($2::int IS NULL OR j.id=$2) ORDER BY a.created_at DESC, a.id DESC`, [actor.id, jobId]);
  const stats = {};
  for (const row of rows) stats[row.status] = (stats[row.status] ?? 0) + 1;
  return { applications: rows, stats };
}

export async function details(run, actor, id) {
  const inner = await accessApplication(run, actor, id);
  // Do not return the seeker user ID, provider user ID, or consent linkage.
  const application = Object.fromEntries(['id','job_id','status','title','location','provider','created_at','updated_at',
    'candidate_snapshot','introduction','offer_terms','offer_response_at','withdrawn_at','withdrawal_note','vacancies']
    .map(key => [key, inner[key]]));
  const history = await run(`SELECT h.id, h.status, h.created_at, u.role AS actor_role
    FROM inclusive_jobs.application_status_history h LEFT JOIN inclusive_jobs.users u ON u.id=h.changed_by_user_id
    WHERE h.application_id=$1 ORDER BY h.id`, [id]);
  const interview = await run(`SELECT starts_at,time_zone,interview_type,instructions,meeting_url,arrangements,status,
    reschedule_message,updated_at FROM inclusive_jobs.application_interviews WHERE application_id=$1`, [id]);
  const accommodations = await run(`SELECT id, category, requested_adjustment, status, response_note, created_at, updated_at
    FROM inclusive_jobs.accommodation_requests WHERE application_id=$1
    AND ($2 OR shared_at IS NOT NULL) ORDER BY id`, [id, actor.role === 'seeker']);
  if (actor.role === 'seeker' && inner.assisted_consent_id) {
    const { rows: [source] } = await run(`SELECT o.name FROM inclusive_jobs.assistance_consents c
      JOIN inclusive_jobs.organizations o ON o.id=c.organization_id WHERE c.id=$1 AND c.seeker_id=$2`,
      [inner.assisted_consent_id, actor.id]);
    application.assisted_by = source?.name;
  }
  return { application, history: history.rows, interview: interview.rows[0] ?? null, accommodations: accommodations.rows };
}

export async function candidateSnapshot(run, seeker) {
  const { rows: [row] } = await run(`SELECT COALESCE(u.full_name,p.display_name) AS full_name, p.location AS city, p.private_details
    FROM inclusive_jobs.seeker_profiles p JOIN inclusive_jobs.users u ON u.id=p.user_id WHERE p.user_id=$1`, [seeker]);
  check(row, 'Profile was not found.', 404);
  const snapshot = { full_name: row.full_name, city: row.city };
  for (const key of ['education_level','experience','skills','vocational_skills','artistic_talents']) {
    if (row.private_details[key] != null) snapshot[key] = row.private_details[key];
  }
  return snapshot;
}

export const snapshotVersion = snapshot => createHash('sha256').update(JSON.stringify(snapshot)).digest('hex');

export async function notification(run, user, type, params = {}) {
  const {rows:[record]}=await run(`INSERT INTO inclusive_jobs.notifications (user_id,event_key,message,event_type,event_params)
    VALUES ($1,$2,$3,$4,$5) RETURNING id`, [user, randomUUID(), recruitmentEvents[type], type, params]);
  await enqueueWhatsApp(run,record.id,user,type,params);
}

export async function recordStatus(run, actor, application, status, action = 'application_updated') {
  await run('INSERT INTO inclusive_jobs.application_status_history (application_id,changed_by_user_id,status) VALUES ($1,$2,$3)',
    [application, actor, status]);
  await audit(run, actor, action, 'application', application);
}

export async function liveApplicationJob(run, id, lock = false) {
  if (lock) {
    await run(`SELECT o.id FROM inclusive_jobs.jobs j JOIN inclusive_jobs.organizations o ON o.id=j.organization_id
      JOIN inclusive_jobs.users owner ON owner.id=o.owner_user_id WHERE j.id=$1 FOR UPDATE OF o, owner`, [id]);
  }
  const { rows: [job] } = await run(`SELECT j.id, j.title, ${publicLocation}, o.name AS provider, o.owner_user_id
    FROM inclusive_jobs.jobs j JOIN inclusive_jobs.organizations o ON o.id=j.organization_id
    JOIN inclusive_jobs.users owner ON owner.id=o.owner_user_id
    WHERE j.id=$1 AND ${eligibleJob} ${lock ? 'FOR UPDATE OF j' : ''}`, [id]);
  check(job, 'This job is not accepting applications.', 409);
  return job;
}
