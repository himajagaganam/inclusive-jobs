ALTER TABLE inclusive_jobs.organizations
  ADD COLUMN provider_type text,
  ADD COLUMN private_contact_email text CHECK (private_contact_email IS NULL OR length(private_contact_email) <= 254);

UPDATE inclusive_jobs.organizations
SET provider_type = CASE WHEN owner_role = 'ngo' THEN 'ngo' ELSE 'company' END;

ALTER TABLE inclusive_jobs.organizations
  ALTER COLUMN provider_type SET DEFAULT 'company',
  ALTER COLUMN provider_type SET NOT NULL,
  ADD CONSTRAINT organizations_provider_type_check CHECK (provider_type IN (
    'individual', 'household', 'small_business', 'hospitality', 'retail', 'event_organizer',
    'freelance_client', 'company', 'education', 'ngo', 'other'
  ));

ALTER TABLE inclusive_jobs.jobs
  DROP CONSTRAINT jobs_publication_status_check,
  DROP CONSTRAINT jobs_employment_type_check,
  ADD CONSTRAINT jobs_publication_status_check CHECK (publication_status IN ('draft', 'published', 'paused', 'closed')),
  ADD CONSTRAINT jobs_employment_type_check CHECK (employment_type IN (
    'full_time', 'part_time', 'contract', 'internship', 'temporary', 'freelance', 'apprenticeship'
  )),
  ADD COLUMN category text NOT NULL DEFAULT 'other' CHECK (category IN (
    'household', 'hospitality', 'arts', 'retail', 'trades', 'crafts', 'education',
    'logistics', 'healthcare', 'administration', 'customer_service', 'technology', 'freelance', 'other'
  )),
  ADD COLUMN custom_category text CHECK (custom_category IS NULL OR length(btrim(custom_category)) BETWEEN 1 AND 100),
  ADD COLUMN education_level text NOT NULL DEFAULT 'unspecified' CHECK (
    education_level IN ('none', 'school', 'vocational', 'higher', 'unspecified')
  ),
  ADD COLUMN qualifications text,
  ADD COLUMN responsibilities text,
  ADD COLUMN vacancies integer CHECK (vacancies >= 0),
  ADD COLUMN application_deadline timestamptz,
  ADD COLUMN salary_frequency text CHECK (salary_frequency IN ('hour', 'day', 'week', 'month', 'year', 'project')),
  ADD COLUMN training_available boolean,
  ADD COLUMN work_schedule text,
  ADD COLUMN moderation_status text NOT NULL DEFAULT 'visible' CHECK (moderation_status IN ('visible', 'under_review', 'hidden')),
  ADD COLUMN content_language text NOT NULL DEFAULT 'en' CHECK (content_language ~ '^[a-z]{2,3}(-[a-zA-Z0-9]{2,8})*$'),
  ADD COLUMN is_demo boolean NOT NULL DEFAULT false;

CREATE INDEX jobs_public_category_idx ON inclusive_jobs.jobs (category)
  WHERE publication_status = 'published' AND moderation_status = 'visible';
