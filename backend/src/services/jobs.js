import { publicLocation } from './public-job-location.js';
import { query } from '../config/db.js';

const publishedJobs = `
  SELECT j.id, j.title, j.description, ${publicLocation}, j.work_mode, j.employment_type,
         j.min_years_experience, j.salary_min, j.salary_max, j.salary_currency,
         j.published_at,
         j.category, j.custom_category, j.education_level, j.qualifications, j.responsibilities,
         j.vacancies, j.application_deadline, j.salary_frequency, j.training_available,
         j.work_schedule, j.content_language, j.is_demo, j.accommodation_available,
         CASE
           WHEN j.application_deadline <= now() THEN 'expired'
           WHEN j.vacancies = 0 THEN 'filled'
           ELSE 'open'
         END AS availability,
         json_build_object('id', o.id, 'name', o.name,
                           'verification_status', o.verification_status, 'provider_type', o.provider_type) AS organization,
         ARRAY(
           SELECT s.name FROM inclusive_jobs.job_skills AS js
           JOIN inclusive_jobs.skills AS s ON s.id = js.skill_id
           WHERE js.job_id = j.id ORDER BY s.name
         ) AS required_skills,
         COALESCE((
           SELECT json_agg(json_build_object('name', f.name, 'status', jf.status) ORDER BY f.name)
           FROM inclusive_jobs.job_accessibility_features AS jf
           JOIN inclusive_jobs.accessibility_features AS f ON f.id = jf.feature_id
           WHERE jf.job_id = j.id
         ), '[]'::json) AS accessibility_features
  FROM inclusive_jobs.jobs AS j
  JOIN inclusive_jobs.organizations AS o ON o.id = j.organization_id
  JOIN inclusive_jobs.users AS owner ON owner.id = o.owner_user_id
  WHERE j.publication_status = 'published' AND j.moderation_status = 'visible' AND j.published_at <= now()
    AND (j.is_demo OR (o.verification_status = 'verified' AND owner.account_status = 'active'))
    AND (j.is_demo OR (j.vacancies > 0 AND j.application_deadline > now()))
`;

export const eligibleJobs = `${publishedJobs}
  AND o.verification_status = 'verified' AND owner.account_status = 'active'
  AND j.vacancies > 0 AND j.application_deadline > now()`;

export async function listEligibleJobs(runQuery = query) {
  const { rows } = await runQuery(eligibleJobs);
  return rows;
}

export async function findEligibleJob(id, runQuery = query) {
  const { rows: [job] } = await runQuery(`${eligibleJobs} AND j.id = $1`, [id]);
  return job;
}

export async function listPublishedJobs(runQuery = query) {
  const result = await runQuery(`${publishedJobs} ORDER BY j.published_at DESC, j.id DESC`);
  return result.rows;
}

export async function findPublishedJob(id, runQuery = query) {
  const result = await runQuery(`${publishedJobs} AND j.id = $1`, [id]);
  return result.rows[0];
}
