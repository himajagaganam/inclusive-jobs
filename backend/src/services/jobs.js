import { query } from '../config/db.js';

const publishedJobs = `
  SELECT j.id, j.title, j.description, j.location, j.work_mode, j.employment_type,
         j.min_years_experience, j.salary_min, j.salary_max, j.salary_currency,
         j.published_at,
         json_build_object('id', o.id, 'name', o.name,
                           'verification_status', o.verification_status) AS organization,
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
  WHERE j.publication_status = 'published'
`;

export async function listPublishedJobs() {
  const result = await query(`${publishedJobs} ORDER BY j.published_at DESC, j.id DESC`);
  return result.rows;
}

export async function findPublishedJob(id) {
  const result = await query(`${publishedJobs} AND j.id = $1`, [id]);
  return result.rows[0];
}
