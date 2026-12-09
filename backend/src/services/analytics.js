import { eligibleJobs } from './jobs.js';
import { check } from '../utils/dashboard-validation.js';

const applicationTotals = `
  (SELECT count(*)::int FROM applications) AS applications,
  (SELECT count(*)::int FROM applications WHERE status='offer_accepted') AS accepted,
  (SELECT count(*)::int FROM applications WHERE status IN ('offered','offer_accepted','offer_declined')) AS decided_pipeline,
  (SELECT count(*)::int FROM applications WHERE status='shortlisted') AS shortlisted,
  (SELECT count(*)::int FROM applications a JOIN inclusive_jobs.application_interviews i
    ON i.application_id=a.id WHERE i.status='scheduled' AND i.starts_at >= now()
    AND a.status='interview_scheduled') AS interviews,
  (SELECT COALESCE(jsonb_object_agg(status, total), '{}'::jsonb) FROM (
    SELECT status, count(*)::int AS total FROM applications GROUP BY status
  ) counts) AS statuses`;

const ownership = `JOIN inclusive_jobs.organizations o ON o.id=j.organization_id WHERE o.owner_user_id=$1`;
const group = (field, table, clause = '') => `COALESCE((SELECT json_agg(g ORDER BY count DESC, label)
  FROM (SELECT ${field} AS label, count(*)::int AS count FROM ${table} GROUP BY 1 ${clause}
  ORDER BY count DESC, label LIMIT 30) g), '[]'::json)`;

export function createAnalytics(db, recommendations) {
  async function seeker(user) {
    const [{ rows: [row] }, recommended] = await Promise.all([
      db.query(`WITH applications AS (SELECT id,status FROM inclusive_jobs.applications WHERE seeker_id=$1)
        SELECT ${applicationTotals}, (SELECT count(*)::int FROM inclusive_jobs.saved_jobs WHERE seeker_id=$1) AS saved`, [user]),
      recommendations.count(),
    ]);
    return { applications: row.applications, interviews: row.interviews, statuses: row.statuses, saved: row.saved, recommended };
  }

  async function employer(user, job) {
    if (job !== null) {
      const { rowCount } = await db.query(`SELECT 1 FROM inclusive_jobs.jobs j ${ownership} AND j.id=$2`, [user, job]);
      check(rowCount, 'Job not found', 404);
    }
    const { rows: [row] } = await db.query(`WITH owned AS (
      SELECT j.* FROM inclusive_jobs.jobs j ${ownership} AND ($2::integer IS NULL OR j.id=$2)
    ), applications AS (SELECT a.id,a.status FROM inclusive_jobs.applications a JOIN owned j ON j.id=a.job_id),
    eligible AS (${eligibleJobs})
    SELECT ${applicationTotals},
      (SELECT count(*)::int FROM owned) AS jobs,
      (SELECT count(*)::int FROM owned WHERE publication_status='published') AS published,
      (SELECT count(*)::int FROM owned WHERE publication_status='draft' AND moderation_status<>'under_review') AS drafts,
      (SELECT count(*)::int FROM owned WHERE moderation_status='under_review') AS pending,
      (SELECT count(*)::int FROM owned WHERE publication_status='closed') AS closed,
      (SELECT count(*)::int FROM owned WHERE publication_status='paused') AS paused,
      (SELECT COALESCE(sum(e.vacancies),0)::int FROM eligible e JOIN owned j ON e.id=j.id) AS vacancies`, [user, job]);
    return { ...row, acceptance_rate: row.decided_pipeline ? Math.round(100 * row.accepted / row.decided_pipeline) : null };
  }

  async function ngo(user) {
    const { rows: [row] } = await db.query(`WITH permitted AS (
      SELECT c.id, c.seeker_id, c.share_profile FROM inclusive_jobs.assistance_consents c
      JOIN inclusive_jobs.organizations o ON o.id=c.organization_id
      WHERE o.owner_user_id=$1 AND o.owner_role='ngo' AND o.verification_status='verified' AND c.status='active'
    )
    SELECT (SELECT count(*)::int FROM permitted) AS relationships,
      (SELECT count(*)::int FROM inclusive_jobs.assistance_suggestions s JOIN permitted p ON p.id=s.consent_id) AS suggestions,
      (SELECT count(*)::int FROM inclusive_jobs.audit_logs l JOIN permitted p ON p.id=l.entity_id
        WHERE l.entity_type='consent') AS assistance_events,
      (SELECT count(*)::int FROM inclusive_jobs.applications a JOIN permitted p
        ON p.id=a.assisted_consent_id AND p.seeker_id=a.seeker_id WHERE p.share_profile) AS assisted_applications,
      (SELECT count(*)::int FROM inclusive_jobs.applications a JOIN permitted p
        ON p.id=a.assisted_consent_id AND p.seeker_id=a.seeker_id WHERE p.share_profile AND a.status='offer_accepted') AS assisted_acceptances`, [user]);
    return row;
  }

  async function admin() {
    const { rows: [row] } = await db.query(`WITH jobs AS (
      SELECT * FROM inclusive_jobs.jobs WHERE NOT is_demo
    ), applications AS (
      SELECT a.id,a.status FROM inclusive_jobs.applications a JOIN jobs j ON j.id=a.job_id
    ), eligible AS (${eligibleJobs}), live AS (
      SELECT * FROM eligible WHERE NOT is_demo
    )
    SELECT ${applicationTotals},
      (SELECT count(*)::int FROM inclusive_jobs.organizations o WHERE o.verification_status='verified'
        AND NOT EXISTS (SELECT 1 FROM inclusive_jobs.jobs j WHERE j.organization_id=o.id AND j.is_demo)) AS verified,
      (SELECT count(*)::int FROM inclusive_jobs.organizations o WHERE o.verification_status IN ('unverified','pending')
        AND NOT EXISTS (SELECT 1 FROM inclusive_jobs.jobs j WHERE j.organization_id=o.id AND j.is_demo)) AS pending_providers,
      (SELECT count(*)::int FROM live) AS published,
      (SELECT count(*)::int FROM jobs WHERE moderation_status='under_review') AS pending,
      (SELECT COALESCE(sum(vacancies),0)::int FROM live) AS vacancies,
      (SELECT count(*)::int FROM inclusive_jobs.jobs WHERE is_demo) AS demo_jobs,
      (SELECT count(*)::int FROM inclusive_jobs.recruitment_reports r JOIN applications a ON a.id=r.application_id) AS reports,
      ${group('u.role', `inclusive_jobs.users u WHERE NOT EXISTS (
        SELECT 1 FROM inclusive_jobs.organizations o JOIN inclusive_jobs.jobs j ON j.organization_id=o.id
        WHERE o.owner_user_id=u.id AND j.is_demo
      )`)} AS roles,
      ${group('category','live')} AS categories,
      ${group('location','live','HAVING count(*) >= 5')} AS locations,
      ${group('employment_type','live')} AS employment_types,
      ${group("to_char(published_at AT TIME ZONE 'UTC','YYYY-MM')", "live WHERE published_at >= date_trunc('month', now() AT TIME ZONE 'UTC') - interval '11 months'", 'HAVING count(*) >= 5')} AS activity`);
    return row;
  }

  return { seeker, employer, ngo, admin };
}
