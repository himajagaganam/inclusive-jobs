-- Baseline migration 001. The runner creates and owns the inclusive_jobs schema.
CREATE TABLE inclusive_jobs.users (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL UNIQUE CHECK (email = lower(email) AND length(email) > 0),
  password_hash text NOT NULL CHECK (length(password_hash) > 0),
  role text NOT NULL CHECK (role IN ('seeker', 'employer', 'ngo', 'admin')),
  account_status text NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'suspended', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, role)
);

CREATE TABLE inclusive_jobs.seeker_profiles (
  user_id integer PRIMARY KEY,
  role text NOT NULL DEFAULT 'seeker' CHECK (role = 'seeker'),
  display_name text NOT NULL,
  location text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (user_id, role) REFERENCES inclusive_jobs.users (id, role) ON DELETE CASCADE
);

CREATE TABLE inclusive_jobs.organizations (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  owner_user_id integer NOT NULL UNIQUE,
  owner_role text NOT NULL CHECK (owner_role IN ('employer', 'ngo')),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  verification_status text NOT NULL DEFAULT 'unverified'
    CHECK (verification_status IN ('unverified', 'pending', 'verified', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (owner_user_id, owner_role) REFERENCES inclusive_jobs.users (id, role)
);

CREATE TABLE inclusive_jobs.skills (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE
);

CREATE TABLE inclusive_jobs.seeker_skills (
  seeker_id integer REFERENCES inclusive_jobs.seeker_profiles (user_id) ON DELETE CASCADE,
  skill_id integer REFERENCES inclusive_jobs.skills (id),
  PRIMARY KEY (seeker_id, skill_id)
);

CREATE TABLE inclusive_jobs.jobs (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  organization_id integer NOT NULL REFERENCES inclusive_jobs.organizations (id),
  slug text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  location text NOT NULL,
  work_mode text NOT NULL CHECK (work_mode IN ('on_site', 'hybrid', 'remote')),
  employment_type text NOT NULL CHECK (employment_type IN ('full_time', 'part_time', 'contract', 'internship')),
  min_years_experience integer NOT NULL DEFAULT 0 CHECK (min_years_experience >= 0),
  salary_min integer CHECK (salary_min >= 0),
  salary_max integer CHECK (salary_max >= salary_min),
  salary_currency text CHECK (salary_currency ~ '^[A-Z]{3}$'),
  publication_status text NOT NULL DEFAULT 'draft'
    CHECK (publication_status IN ('draft', 'published', 'closed')),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, slug),
  CHECK ((salary_min IS NULL AND salary_max IS NULL AND salary_currency IS NULL)
    OR (salary_min IS NOT NULL AND salary_max IS NOT NULL AND salary_currency IS NOT NULL)),
  CHECK (publication_status <> 'published' OR published_at IS NOT NULL)
);

CREATE INDEX jobs_published_order_idx ON inclusive_jobs.jobs (published_at DESC, id DESC)
  WHERE publication_status = 'published';

CREATE TABLE inclusive_jobs.job_skills (
  job_id integer REFERENCES inclusive_jobs.jobs (id) ON DELETE CASCADE,
  skill_id integer REFERENCES inclusive_jobs.skills (id),
  PRIMARY KEY (job_id, skill_id)
);

CREATE TABLE inclusive_jobs.accessibility_features (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE
);

-- No row is required. Future authorized candidate endpoints must keep these private.
CREATE TABLE inclusive_jobs.seeker_accessibility_needs (
  seeker_id integer REFERENCES inclusive_jobs.seeker_profiles (user_id) ON DELETE CASCADE,
  feature_id integer REFERENCES inclusive_jobs.accessibility_features (id),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (seeker_id, feature_id)
);

CREATE TABLE inclusive_jobs.job_accessibility_features (
  job_id integer REFERENCES inclusive_jobs.jobs (id) ON DELETE CASCADE,
  feature_id integer REFERENCES inclusive_jobs.accessibility_features (id),
  status text NOT NULL DEFAULT 'unknown' CHECK (status IN ('confirmed', 'unavailable', 'unknown')),
  PRIMARY KEY (job_id, feature_id)
);

CREATE TABLE inclusive_jobs.applications (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  seeker_id integer NOT NULL REFERENCES inclusive_jobs.seeker_profiles (user_id),
  job_id integer NOT NULL REFERENCES inclusive_jobs.jobs (id),
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN (
    'submitted', 'under_review', 'shortlisted', 'interview_scheduled', 'offered', 'rejected', 'withdrawn'
  )),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (seeker_id, job_id)
);

CREATE INDEX applications_job_idx ON inclusive_jobs.applications (job_id);

CREATE TABLE inclusive_jobs.application_status_history (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  application_id integer NOT NULL REFERENCES inclusive_jobs.applications (id),
  changed_by_user_id integer REFERENCES inclusive_jobs.users (id) ON DELETE SET NULL,
  status text NOT NULL CHECK (status IN (
    'submitted', 'under_review', 'shortlisted', 'interview_scheduled', 'offered', 'rejected', 'withdrawn'
  )),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX application_history_idx ON inclusive_jobs.application_status_history (application_id, created_at);

-- Restrict future access to the applicant and authorized accommodation coordinators.
CREATE TABLE inclusive_jobs.accommodation_requests (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  application_id integer NOT NULL REFERENCES inclusive_jobs.applications (id),
  requested_adjustment text NOT NULL CHECK (length(btrim(requested_adjustment)) > 0),
  status text NOT NULL DEFAULT 'requested' CHECK (status IN (
    'requested', 'in_review', 'approved', 'declined', 'fulfilled', 'withdrawn'
  )),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX accommodation_application_idx ON inclusive_jobs.accommodation_requests (application_id);

CREATE TABLE inclusive_jobs.saved_jobs (
  seeker_id integer REFERENCES inclusive_jobs.seeker_profiles (user_id) ON DELETE CASCADE,
  job_id integer REFERENCES inclusive_jobs.jobs (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (seeker_id, job_id)
);

CREATE TABLE inclusive_jobs.notifications (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id integer NOT NULL REFERENCES inclusive_jobs.users (id) ON DELETE CASCADE,
  event_key text NOT NULL,
  message text NOT NULL,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, event_key)
);

CREATE INDEX notifications_user_created_idx ON inclusive_jobs.notifications (user_id, created_at DESC);

CREATE TABLE inclusive_jobs.audit_logs (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_user_id integer REFERENCES inclusive_jobs.users (id) ON DELETE SET NULL,
  action text NOT NULL CHECK (action IN ('organization_verified', 'job_published', 'account_suspended')),
  entity_type text NOT NULL CHECK (entity_type IN ('organization', 'job', 'user')),
  entity_id integer NOT NULL CHECK (entity_id > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX audit_entity_idx ON inclusive_jobs.audit_logs (entity_type, entity_id, created_at DESC);
