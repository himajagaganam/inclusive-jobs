import { randomUUID } from 'node:crypto';
import { allowedFields, check, jobFields, validateJob } from '../utils/dashboard-validation.js';

const editable = jobFields.filter(key => !['required_skills', 'accessibility_features'].includes(key));

export const jobStatus = `CASE
  WHEN j.moderation_status = 'under_review' THEN 'pending'
  WHEN j.moderation_status = 'rejected' THEN 'rejected'
  WHEN j.publication_status = 'published' AND j.application_deadline <= now() THEN 'expired'
  ELSE j.publication_status END`;

const jobProjection = `j.*, ${jobStatus} AS status,
  ARRAY(SELECT s.name FROM inclusive_jobs.job_skills AS js
    JOIN inclusive_jobs.skills AS s ON s.id = js.skill_id WHERE js.job_id = j.id ORDER BY s.name) AS required_skills,
  COALESCE((SELECT json_agg(json_build_object('id', f.feature_id, 'status', f.status))
    FROM inclusive_jobs.job_accessibility_features AS f WHERE f.job_id = j.id), '[]'::json) AS accessibility_features`;

export async function audit(run, actor, action, type, id) {
  await run('INSERT INTO inclusive_jobs.audit_logs (actor_user_id, action, entity_type, entity_id) VALUES ($1, $2, $3, $4)',
    [actor, action, type, id]);
}

export function requireOpening(job) {
  check(job.vacancies > 0 && job.application_deadline && new Date(job.application_deadline) > new Date(),
    'Set at least one vacancy and a future application deadline.', 409);
}

async function saveRelationships(run, id, skills, features) {
  if (features.length) {
    const ids = features.map(feature => feature.id);
    const { rowCount } = await run('SELECT id FROM inclusive_jobs.accessibility_features WHERE id = ANY($1::int[])', [ids]);
    check(rowCount === ids.length, 'Choose valid accessibility facilities.');
  }
  await run('DELETE FROM inclusive_jobs.job_skills WHERE job_id = $1', [id]);
  await run('DELETE FROM inclusive_jobs.job_accessibility_features WHERE job_id = $1', [id]);
  await run('INSERT INTO inclusive_jobs.skills (name) SELECT unnest($1::text[]) ON CONFLICT (name) DO NOTHING', [skills]);
  await run('INSERT INTO inclusive_jobs.job_skills (job_id, skill_id) SELECT $1, id FROM inclusive_jobs.skills WHERE name = ANY($2::text[])', [id, skills]);
  await run(`INSERT INTO inclusive_jobs.job_accessibility_features (job_id, feature_id, status)
    SELECT $1, feature_id, status FROM unnest($2::int[], $3::text[]) AS item(feature_id, status)`,
    [id, features.map(feature => feature.id), features.map(feature => feature.status)]);
}

export function providerJobs(db) {
  async function organization(run, owner, lock = false) {
    const { rows: [record] } = await run(`SELECT id, name, city, description, provider_type, verification_status, private_contact_email
      FROM inclusive_jobs.organizations WHERE owner_user_id = $1 ${lock ? 'FOR UPDATE' : ''}`, [owner]);
    check(record, 'Provider profile was not found.', 404);
    return record;
  }

  async function owned(run, provider, id, lock = false) {
    const { rows: [job] } = await run(`SELECT ${jobProjection} FROM inclusive_jobs.jobs AS j
      WHERE j.organization_id = $1 AND j.id = $2 ${lock ? 'FOR UPDATE OF j' : ''}`, [provider.id, id]);
    check(job, 'Job not found', 404);
    return job;
  }

  async function overview(owner) {
    const provider = await organization(db.query, owner);
    const { rows: jobs } = await db.query(`SELECT id, title, is_demo, ${jobStatus} AS status, publication_status,
      moderation_status, vacancies, application_deadline, updated_at FROM inclusive_jobs.jobs AS j
      WHERE organization_id = $1 ORDER BY updated_at DESC, id DESC`, [provider.id]);
    const stats = {};
    for (const job of jobs) stats[job.status] = (stats[job.status] ?? 0) + 1;
    return { provider, jobs, stats };
  }

  async function detail(owner, id) {
    return owned(db.query, await organization(db.query, owner), id);
  }

  async function save(owner, id, body) {
    allowedFields(body, [...jobFields, 'draft_version']);
    const { draft_version: version, ...fields } = body;
    return db.transaction(async run => {
      const provider = await organization(run, owner, true);
      const previous = id ? await owned(run, provider, id, true) : null;
      if (previous) check(!previous.is_demo, 'Fictional listings are read-only.', 409);
      if (version !== undefined) check(previous && typeof version === 'string'
        && new Date(version).valueOf() === new Date(previous.updated_at).valueOf(), 'This listing changed. Reload it before saving.', 409);
      const input = validateJob({ ...Object.fromEntries(jobFields.filter(key => previous && key in previous)
        .map(key => [key, previous[key]])), ...fields });
      const values = editable.map(key => input[key]);
      let jobId = id;
      if (!previous) {
        const params = editable.map((_key, index) => `$${index + 1}`).join(', ');
        const { rows: [row] } = await run(`INSERT INTO inclusive_jobs.jobs (${editable.join(', ')}, organization_id, slug, moderation_status)
          VALUES (${params}, $${values.length + 1}, $${values.length + 2}, 'hidden') RETURNING id`,
          [...values, provider.id, randomUUID()]);
        jobId = row.id;
      } else {
        const changes = editable.map((key, index) => `${key} = $${index + 1}`).join(', ');
        await run(`UPDATE inclusive_jobs.jobs SET ${changes}, updated_at = now(),
          publication_status = 'draft', moderation_status = 'hidden' WHERE id = $${values.length + 1}`, [...values, jobId]);
      }
      await saveRelationships(run, jobId, input.required_skills, input.accessibility_features);
      await audit(run, owner, previous ? 'job_edited' : 'job_created', 'job', jobId);
      return owned(run, provider, jobId);
    });
  }

  async function transition(owner, id, action) {
    return db.transaction(async run => {
      const provider = await organization(run, owner, true);
      const job = await owned(run, provider, id, true);
      check(!job.is_demo, 'Fictional listings are read-only.', 409);
      const status = job.publication_status;
      let publication = status;
      let moderation = job.moderation_status;
      let event;
      if (action === 'publish') {
        check(provider.verification_status === 'verified', 'Organization verification is required.', 403);
        check(status === 'draft' && ['hidden', 'rejected'].includes(moderation), 'That job status change is not allowed.', 409);
        requireOpening(job);
        moderation = 'under_review';
        event = 'job_submitted';
      } else if (action === 'pause') {
        check(status === 'published', 'That job status change is not allowed.', 409);
        publication = 'paused';
        event = 'job_paused';
      } else if (action === 'close') {
        check(status !== 'closed', 'That job status change is not allowed.', 409);
        publication = 'closed';
        if (moderation === 'under_review') moderation = 'hidden';
        event = 'job_closed';
      } else {
        check(provider.verification_status === 'verified', 'Organization verification is required.', 403);
        check(['paused', 'closed'].includes(status) && moderation === 'visible', 'That job status change is not allowed.', 409);
        requireOpening(job);
        publication = 'published';
        event = 'job_reopened';
      }
      await run('UPDATE inclusive_jobs.jobs SET publication_status = $1, moderation_status = $2, updated_at = now() WHERE id = $3',
        [publication, moderation, id]);
      await audit(run, owner, event, 'job', id);
      return owned(run, provider, id);
    });
  }

  return { overview, detail, save, transition };
}
