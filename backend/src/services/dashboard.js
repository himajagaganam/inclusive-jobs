import { createAnalytics } from './analytics.js';
import { createRecommendations } from './recommendations.js';
import { createResumes } from './resumes.js';
import { randomUUID } from 'node:crypto';
import { query, transaction } from '../config/db.js';
import { audit, providerJobs, requireOpening } from './dashboard-jobs.js';
import { allowedFields, check, choice, validateProfile, validateProvider } from '../utils/dashboard-validation.js';

async function notify(run, user, key, message) {
  await run('INSERT INTO inclusive_jobs.notifications (user_id, event_key, message) VALUES ($1, $2, $3)',
    [user, key, message]);
}

export function createDashboardService(db = { query, transaction }) {
  const jobs = providerJobs(db);

  async function profile(user, run = db.query) {
    const { rows: [row] } = await run(`SELECT COALESCE(u.full_name, p.display_name) AS full_name,
      p.location AS city, p.private_details FROM inclusive_jobs.seeker_profiles AS p
      JOIN inclusive_jobs.users AS u ON u.id = p.user_id WHERE p.user_id = $1`, [user]);
    check(row, 'Profile was not found.', 404);
    return { ...row.private_details, full_name: row.full_name, city: row.city };
  }

  async function saveProfile(user, body) {
    const { fullName, city, details } = validateProfile(body);
    return db.transaction(async run => {
      const { rowCount } = await run('UPDATE inclusive_jobs.users SET full_name = $2, updated_at = now() WHERE id = $1 AND role = $3',
        [user, fullName, 'seeker']);
      check(rowCount, 'Profile was not found.', 404);
      await run(`UPDATE inclusive_jobs.seeker_profiles SET display_name = $2, location = $3,
        private_details = $4, updated_at = now() WHERE user_id = $1`, [user, fullName, city, details]);
      return profile(user, run);
    });
  }

  async function saved(user) {
    const { rows } = await db.query(`SELECT j.id,
      CASE WHEN j.moderation_status = 'visible' AND j.publication_status IN ('published','paused','closed')
        THEN j.title ELSE s.title_at_save END AS title, j.is_demo, s.created_at AS saved_at,
      CASE
        WHEN (NOT j.is_demo AND (o.verification_status <> 'verified' OR u.account_status <> 'active'))
          OR j.moderation_status <> 'visible' OR j.publication_status NOT IN ('published','paused','closed') THEN 'unavailable'
        WHEN j.publication_status IN ('closed','paused') THEN j.publication_status
        WHEN j.application_deadline <= now() THEN 'expired'
        WHEN j.vacancies = 0 THEN 'filled'
        WHEN NOT j.is_demo AND (j.vacancies IS NULL OR j.application_deadline IS NULL) THEN 'unavailable'
        ELSE 'open'
      END AS availability
      FROM inclusive_jobs.saved_jobs AS s JOIN inclusive_jobs.jobs AS j ON j.id = s.job_id
      JOIN inclusive_jobs.organizations AS o ON o.id = j.organization_id
      JOIN inclusive_jobs.users AS u ON u.id = o.owner_user_id
      WHERE s.seeker_id = $1 ORDER BY s.created_at DESC, j.id DESC`, [user]);
    return rows;
  }

  async function saveJob(user, job, add) {
    if (!add) {
      await db.query('DELETE FROM inclusive_jobs.saved_jobs WHERE seeker_id = $1 AND job_id = $2', [user, job]);
      return;
    }
    const result = await db.query(`WITH eligible AS (
      SELECT j.id, j.title FROM inclusive_jobs.jobs AS j JOIN inclusive_jobs.organizations AS o ON o.id = j.organization_id
      JOIN inclusive_jobs.users AS u ON u.id = o.owner_user_id
      WHERE j.id = $2 AND j.publication_status = 'published' AND j.moderation_status = 'visible'
        AND j.published_at <= now() AND (j.is_demo OR
          (o.verification_status = 'verified' AND u.account_status = 'active' AND j.vacancies > 0 AND j.application_deadline > now()))
    ), inserted AS (
      INSERT INTO inclusive_jobs.saved_jobs (seeker_id, job_id, title_at_save) SELECT $1, id, title FROM eligible
      ON CONFLICT DO NOTHING
    ) SELECT EXISTS (SELECT 1 FROM eligible) AS eligible`, [user, job]);
    check(result.rows[0].eligible, 'Job not found', 404);
  }

  async function changeProvider(owner, role, body) {
    const values = validateProvider(body, role);
    return db.transaction(async run => {
      const { rows: [provider] } = await run(`UPDATE inclusive_jobs.organizations SET
        verification_status = CASE WHEN name IS DISTINCT FROM $2 OR city IS DISTINCT FROM $3
          OR provider_type IS DISTINCT FROM $6 THEN 'unverified' ELSE verification_status END,
        name = $2, city = $3, description = $4, private_contact_email = $5, provider_type = $6, updated_at = now()
        WHERE owner_user_id = $1
        RETURNING id, name, city, description, private_contact_email, provider_type, verification_status`, [owner, ...values]);
      check(provider, 'Provider profile was not found.', 404);
      return provider;
    });
  }

  async function adminOverview() {
    const [stats, users, providers, reviews, activity] = await Promise.all([
      db.query(`SELECT (SELECT count(*)::int FROM inclusive_jobs.users) AS users,
        (SELECT count(*)::int FROM inclusive_jobs.organizations) AS providers,
        (SELECT count(*)::int FROM inclusive_jobs.jobs j JOIN inclusive_jobs.organizations o ON o.id=j.organization_id
          JOIN inclusive_jobs.users u ON u.id=o.owner_user_id WHERE j.publication_status='published'
          AND j.moderation_status='visible' AND j.published_at<=now()
          AND (j.is_demo OR (o.verification_status='verified' AND u.account_status='active'
            AND j.vacancies>0 AND j.application_deadline>now()))) AS published,
        (SELECT count(*)::int FROM inclusive_jobs.organizations WHERE verification_status IN ('unverified','pending')) AS verification,
        (SELECT count(*)::int FROM inclusive_jobs.jobs WHERE moderation_status='under_review') AS reviews`),
      db.query('SELECT id, full_name, role, account_status FROM inclusive_jobs.users ORDER BY id DESC LIMIT 100'),
      db.query(`SELECT id, name, provider_type, city, description, verification_status
        FROM inclusive_jobs.organizations WHERE verification_status IN ('unverified','pending','rejected')
        ORDER BY updated_at DESC LIMIT 100`),
      db.query(`SELECT j.id, j.title, j.description, j.responsibilities, j.qualifications, j.location,
        j.category, j.custom_category, j.education_level, j.min_years_experience, j.work_schedule,
        j.work_mode, j.employment_type, j.salary_min, j.salary_max, j.salary_currency, j.salary_frequency,
        j.vacancies, j.application_deadline, j.content_language, j.accommodation_available, j.training_available,
        o.name AS provider_name, o.verification_status,
        ARRAY(SELECT s.name FROM inclusive_jobs.job_skills js JOIN inclusive_jobs.skills s ON s.id=js.skill_id
          WHERE js.job_id=j.id ORDER BY s.name) AS required_skills,
        COALESCE((SELECT json_agg(json_build_object('name', f.name, 'status', a.status))
          FROM inclusive_jobs.job_accessibility_features a JOIN inclusive_jobs.accessibility_features f ON f.id=a.feature_id
          WHERE a.job_id=j.id), '[]'::json) AS accessibility_features
        FROM inclusive_jobs.jobs j JOIN inclusive_jobs.organizations o ON o.id=j.organization_id
        WHERE j.moderation_status='under_review' ORDER BY j.updated_at LIMIT 100`),
      db.query('SELECT id, actor_user_id, action, entity_type, entity_id, created_at FROM inclusive_jobs.audit_logs ORDER BY id DESC LIMIT 50'),
    ]);
    return { stats: stats.rows[0], users: users.rows, providers: providers.rows, reviews: reviews.rows, activity: activity.rows };
  }

  async function verifyProvider(actor, id, body) {
    allowedFields(body, ['decision']);
    const approved = choice(body.decision, ['approve', 'reject']) === 'approve';
    return db.transaction(async run => {
      const { rows: [row] } = await run(`UPDATE inclusive_jobs.organizations SET verification_status = $2, updated_at = now()
        WHERE id = $1 AND verification_status IS DISTINCT FROM $2 RETURNING owner_user_id`, [id, approved ? 'verified' : 'rejected']);
      check(row, 'Provider verification could not be changed.', 409);
      await audit(run, actor, approved ? 'organization_verified' : 'organization_rejected', 'organization', id);
      await notify(run, row.owner_user_id, 'provider-' + id + '-' + randomUUID(),
        approved ? 'Your provider profile was approved.' : 'Your provider profile was rejected.');
    });
  }

  async function reviewJob(actor, id, body) {
    allowedFields(body, ['decision']);
    const approved = choice(body.decision, ['approve', 'reject']) === 'approve';
    return db.transaction(async run => {
      const { rows: [provider] } = await run(`SELECT o.id, o.verification_status, o.owner_user_id, u.account_status
        FROM inclusive_jobs.organizations o JOIN inclusive_jobs.jobs j ON j.organization_id=o.id
        JOIN inclusive_jobs.users u ON u.id=o.owner_user_id WHERE j.id=$1 FOR UPDATE OF o, u`, [id]);
      check(provider, 'Job not found', 404);
      const { rows: [job] } = await run(`SELECT id, vacancies, application_deadline, publication_status, moderation_status
        FROM inclusive_jobs.jobs WHERE id=$1 AND organization_id=$2 FOR UPDATE`, [id, provider.id]);
      check(job?.publication_status === 'draft' && job.moderation_status === 'under_review', 'That job status change is not allowed.', 409);
      if (approved) {
        check(provider.verification_status === 'verified' && provider.account_status === 'active', 'Organization verification is required.', 409);
        requireOpening(job);
      }
      await run(`UPDATE inclusive_jobs.jobs SET publication_status=$2, moderation_status=$3,
        published_at=CASE WHEN $2='published' THEN now() ELSE published_at END, updated_at=now() WHERE id=$1`,
        [id, approved ? 'published' : 'draft', approved ? 'visible' : 'rejected']);
      await audit(run, actor, approved ? 'job_published' : 'job_rejected', 'job', id);
      await notify(run, provider.owner_user_id, 'job-' + id + '-' + randomUUID(),
        approved ? 'Your job listing was published.' : 'Your job listing was rejected.');
    });
  }

  async function changeAccount(actor, id, body) {
    allowedFields(body, ['decision']);
    const restore = choice(body.decision, ['suspend', 'restore']) === 'restore';
    await db.transaction(async run => {
      const result = await run(`UPDATE inclusive_jobs.users SET account_status=$2, updated_at=now()
        WHERE id=$1 AND role <> 'admin' AND account_status=$3`,
        [id, restore ? 'active' : 'suspended', restore ? 'suspended' : 'active']);
      check(result.rowCount === 1, 'That account status change is not allowed.', 409);
      await audit(run, actor, restore ? 'account_restored' : 'account_suspended', 'user', id);
    });
  }

  async function facilities() {
    const { rows } = await db.query('SELECT id, name FROM inclusive_jobs.accessibility_features ORDER BY name');
    return rows;
  }

  const recommendations = createRecommendations(db, profile);
  const analytics = createAnalytics(db, recommendations);
  return { resumes:createResumes(db), recommendations, analytics, jobs, profile, saveProfile, saved, saveJob, changeProvider, adminOverview, verifyProvider, reviewJob, changeAccount, facilities };
}
