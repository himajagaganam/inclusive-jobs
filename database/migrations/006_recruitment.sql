CREATE TABLE inclusive_jobs.assistance_consents (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  seeker_id integer NOT NULL REFERENCES inclusive_jobs.seeker_profiles(user_id),
  organization_id integer NOT NULL REFERENCES inclusive_jobs.organizations(id),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','revoked')),
  share_profile boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (seeker_id, organization_id)
);

CREATE TABLE inclusive_jobs.assistance_suggestions (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  consent_id integer NOT NULL REFERENCES inclusive_jobs.assistance_consents(id),
  job_id integer NOT NULL REFERENCES inclusive_jobs.jobs(id),
  note text CHECK (length(note) <= 1200),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (consent_id, job_id)
);

ALTER TABLE inclusive_jobs.applications
  DROP CONSTRAINT applications_status_check,
  ADD CONSTRAINT applications_status_check CHECK (status IN (
    'submitted','under_review','shortlisted','interview_scheduled','selected','offered',
    'rejected','withdrawn','offer_accepted','offer_declined'
  )),
  ADD COLUMN introduction text CHECK (length(introduction) <= 2000),
  ADD COLUMN candidate_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(candidate_snapshot) = 'object'),
  ADD COLUMN confirmed_at timestamptz,
  ADD COLUMN assisted_consent_id integer REFERENCES inclusive_jobs.assistance_consents(id),
  ADD COLUMN withdrawal_note text CHECK (length(withdrawal_note) <= 500),
  ADD COLUMN withdrawn_at timestamptz,
  ADD COLUMN offer_terms text CHECK (length(offer_terms) <= 2000),
  ADD COLUMN offer_response_at timestamptz;

ALTER TABLE inclusive_jobs.application_status_history
  DROP CONSTRAINT application_status_history_status_check,
  ADD CONSTRAINT application_status_history_status_check CHECK (status IN (
    'submitted','under_review','shortlisted','interview_scheduled','selected','offered',
    'rejected','withdrawn','offer_accepted','offer_declined'
  ));

CREATE TABLE inclusive_jobs.application_interviews (
  application_id integer PRIMARY KEY REFERENCES inclusive_jobs.applications(id),
  starts_at timestamptz NOT NULL,
  time_zone text NOT NULL CHECK (length(time_zone) BETWEEN 1 AND 80),
  interview_type text NOT NULL CHECK (interview_type IN ('online','telephone','in_person')),
  instructions text NOT NULL CHECK (length(instructions) BETWEEN 1 AND 1200),
  meeting_url text CHECK (length(meeting_url) <= 500 AND meeting_url LIKE 'https://%'),
  arrangements text CHECK (length(arrangements) <= 1200),
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','cancelled')),
  reschedule_message text CHECK (length(reschedule_message) <= 1000),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE inclusive_jobs.accommodation_requests
  DROP CONSTRAINT accommodation_requests_status_check,
  ADD CONSTRAINT accommodation_requests_status_check CHECK (status IN (
    'requested','acknowledged','accepted','alternative_proposed','declined','withdrawn','in_review','approved','fulfilled'
  )),
  ADD COLUMN category text NOT NULL DEFAULT 'other' CHECK (category IN (
    'entrance','restroom','written','sign_language','accessible_documents','extra_time','flexible_hours',
    'remote_interview','seated_work','assistive_technology','other'
  )),
  ADD COLUMN shared_at timestamptz,
  ADD COLUMN response_note text CHECK (length(response_note) <= 1200);

ALTER TABLE inclusive_jobs.notifications
  ADD COLUMN event_type text,
  ADD COLUMN event_params jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(event_params) = 'object');

CREATE TABLE inclusive_jobs.recruitment_reports (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  application_id integer NOT NULL REFERENCES inclusive_jobs.applications(id),
  reporter_user_id integer NOT NULL REFERENCES inclusive_jobs.users(id),
  reason text NOT NULL CHECK (reason IN ('abuse','fraud','privacy','other')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved','dismissed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  UNIQUE (application_id, reporter_user_id)
);

ALTER TABLE inclusive_jobs.audit_logs
  DROP CONSTRAINT audit_logs_action_check,
  DROP CONSTRAINT audit_logs_entity_type_check,
  ADD CONSTRAINT audit_logs_action_check CHECK (action IN (
    'organization_verified','organization_rejected','account_suspended','account_restored',
    'job_created','job_edited','job_submitted','job_published','job_rejected','job_paused','job_closed','job_reopened',
    'application_submitted','application_updated','application_withdrawn','offer_responded',
    'interview_updated','interview_reschedule_requested','accommodation_requested','accommodation_updated',
    'assistance_requested','assistance_granted','assistance_revoked','assistance_suggested','report_filed','report_reviewed'
  )),
  ADD CONSTRAINT audit_logs_entity_type_check CHECK (entity_type IN (
    'organization','job','user','application','consent','report'
  ));

CREATE INDEX applications_seeker_recent_idx ON inclusive_jobs.applications (seeker_id, created_at DESC);
CREATE INDEX assistance_org_idx ON inclusive_jobs.assistance_consents (organization_id, status);
CREATE INDEX recruitment_reports_status_idx ON inclusive_jobs.recruitment_reports (status, created_at);
CREATE INDEX notifications_unread_idx ON inclusive_jobs.notifications (user_id) WHERE read_at IS NULL;
