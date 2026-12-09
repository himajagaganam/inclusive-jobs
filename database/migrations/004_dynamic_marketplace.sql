ALTER TABLE inclusive_jobs.organizations ADD COLUMN city text CHECK (city IS NULL OR length(city) BETWEEN 1 AND 100);

ALTER TABLE inclusive_jobs.seeker_profiles
  ADD COLUMN private_details jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(private_details) = 'object');

ALTER TABLE inclusive_jobs.jobs
  ADD COLUMN accommodation_available boolean,
  DROP CONSTRAINT jobs_moderation_status_check,
  ADD CONSTRAINT jobs_moderation_status_check CHECK (moderation_status IN ('visible', 'under_review', 'hidden', 'rejected'));

ALTER TABLE inclusive_jobs.audit_logs
  DROP CONSTRAINT audit_logs_action_check,
  ADD CONSTRAINT audit_logs_action_check CHECK (action IN (
    'organization_verified', 'organization_rejected', 'account_suspended', 'account_restored',
    'job_created', 'job_edited', 'job_submitted', 'job_published', 'job_rejected',
    'job_paused', 'job_closed', 'job_reopened'
  ));

CREATE INDEX jobs_owner_status_idx ON inclusive_jobs.jobs (organization_id, publication_status, moderation_status);
CREATE INDEX jobs_review_idx ON inclusive_jobs.jobs (updated_at) WHERE moderation_status = 'under_review';
