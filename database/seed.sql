-- Fictional fixtures. Run through npm run db:seed after demo accounts are prepared.
INSERT INTO inclusive_jobs.seeker_profiles (user_id, display_name, location)
SELECT id, 'Demo Candidate ' || split_part(split_part(email, '@', 1), '-', 2), 'Kochi'
FROM inclusive_jobs.users
WHERE role = 'seeker' AND email IN ('candidate-a@example.invalid', 'candidate-b@example.invalid')
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO inclusive_jobs.organizations (owner_user_id, owner_role, name, slug, description)
SELECT u.id, u.role, fixture.name, fixture.slug, fixture.description
FROM (VALUES
  ('bridgework-studio', 'Bridgework Studio (Fictional Demo)', 'An accessible product design and development studio.'),
  ('openpath-collective', 'OpenPath Collective (Fictional Demo)', 'An NGO running employment readiness workshops.'),
  ('cleargrain-analytics', 'Cleargrain Analytics (Fictional Demo)', 'A data reporting consultancy.'),
  ('stillwater-support', 'Stillwater Support (Fictional Demo)', 'A customer support and documentation provider.')
) AS fixture (slug, name, description)
JOIN inclusive_jobs.users AS u ON u.email = fixture.slug || '@example.invalid'
ON CONFLICT DO NOTHING;

INSERT INTO inclusive_jobs.skills (name) VALUES
  ('Community outreach'),
  ('Customer support'),
  ('Data validation'),
  ('Data visualization'),
  ('Facilitation'),
  ('Interview facilitation'),
  ('JavaScript'),
  ('Project coordination'),
  ('SQL'),
  ('Screen reader testing'),
  ('Software testing'),
  ('Spreadsheet analysis'),
  ('Stakeholder communication'),
  ('Technical writing'),
  ('User research'),
  ('Written communication')
ON CONFLICT (name) DO NOTHING;

INSERT INTO inclusive_jobs.accessibility_features (name) VALUES
  ('Wheelchair access'),
  ('Accessible restrooms'),
  ('Assistive technology'),
  ('Flexible working hours'),
  ('Remote work'),
  ('Screen reader compatibility'),
  ('Sign language assistance'),
  ('Quiet workspace')
ON CONFLICT (name) DO NOTHING;

INSERT INTO inclusive_jobs.jobs (
  organization_id, slug, title, description, location, work_mode,
  employment_type, min_years_experience, publication_status, published_at
)
SELECT o.id, f.slug, f.title, f.description, f.location, f.work_mode,
       f.employment_type, f.experience, 'published', now()
FROM (VALUES
  ('bridgework-studio', 'frontend-developer', 'Frontend Developer', 'Build accessible React interfaces and test keyboard navigation with the design team.', 'Bengaluru', 'hybrid', 'full_time', 1),
  ('bridgework-studio', 'qa-analyst', 'QA Analyst', 'Write regression checks for web forms and document reproducible defects.', 'Remote', 'remote', 'full_time', 1),
  ('bridgework-studio', 'ux-intern', 'UX Research Intern', 'Help plan accessible research sessions and summarize participant feedback.', 'Pune', 'hybrid', 'internship', 0),
  ('openpath-collective', 'community-coordinator', 'Community Coordinator', 'Coordinate workshop schedules and respond to participant questions.', 'Kochi', 'on_site', 'full_time', 1),
  ('openpath-collective', 'grant-assistant', 'Grant Reporting Assistant', 'Organize program records and prepare monthly grant updates.', 'Remote', 'remote', 'part_time', 0),
  ('openpath-collective', 'workshop-facilitator', 'Workshop Facilitator', 'Lead small group sessions on workplace communication and job readiness.', 'Kochi', 'hybrid', 'contract', 2),
  ('cleargrain-analytics', 'junior-data-analyst', 'Junior Data Analyst', 'Summarize operations data and write SQL reports for planning meetings.', 'Chennai', 'hybrid', 'full_time', 0),
  ('cleargrain-analytics', 'database-intern', 'Database Operations Intern', 'Review imports and document the checks used to validate reporting data.', 'Remote', 'remote', 'internship', 0),
  ('cleargrain-analytics', 'reporting-specialist', 'Reporting Specialist', 'Maintain dashboard data and explain reporting changes to internal teams.', 'Chennai', 'hybrid', 'contract', 2),
  ('stillwater-support', 'support-associate', 'Customer Support Associate', 'Answer written customer questions and document recurring support issues.', 'Remote', 'remote', 'full_time', 0),
  ('stillwater-support', 'documentation-editor', 'Documentation Editor', 'Revise help articles and check examples for clarity and screen reader use.', 'Remote', 'remote', 'part_time', 1),
  ('stillwater-support', 'operations-assistant', 'Operations Assistant', 'Track incoming requests and coordinate handoffs between service teams.', 'Hyderabad', 'on_site', 'full_time', 0)
) AS f (org_slug, slug, title, description, location, work_mode, employment_type, experience)
JOIN inclusive_jobs.organizations AS o ON o.slug = f.org_slug
ON CONFLICT (organization_id, slug) DO NOTHING;

INSERT INTO inclusive_jobs.job_skills (job_id, skill_id)
SELECT j.id, s.id
FROM (VALUES
  ('bridgework-studio', 'frontend-developer', 'JavaScript'),
  ('bridgework-studio', 'frontend-developer', 'Screen reader testing'),
  ('bridgework-studio', 'qa-analyst', 'Software testing'),
  ('bridgework-studio', 'qa-analyst', 'Written communication'),
  ('bridgework-studio', 'ux-intern', 'User research'),
  ('bridgework-studio', 'ux-intern', 'Interview facilitation'),
  ('openpath-collective', 'community-coordinator', 'Community outreach'),
  ('openpath-collective', 'community-coordinator', 'Written communication'),
  ('openpath-collective', 'grant-assistant', 'Spreadsheet analysis'),
  ('openpath-collective', 'grant-assistant', 'Technical writing'),
  ('openpath-collective', 'workshop-facilitator', 'Facilitation'),
  ('openpath-collective', 'workshop-facilitator', 'Project coordination'),
  ('cleargrain-analytics', 'junior-data-analyst', 'SQL'),
  ('cleargrain-analytics', 'junior-data-analyst', 'Spreadsheet analysis'),
  ('cleargrain-analytics', 'database-intern', 'SQL'),
  ('cleargrain-analytics', 'database-intern', 'Data validation'),
  ('cleargrain-analytics', 'reporting-specialist', 'Data visualization'),
  ('cleargrain-analytics', 'reporting-specialist', 'Stakeholder communication'),
  ('stillwater-support', 'support-associate', 'Customer support'),
  ('stillwater-support', 'support-associate', 'Written communication'),
  ('stillwater-support', 'documentation-editor', 'Technical writing'),
  ('stillwater-support', 'documentation-editor', 'Screen reader testing'),
  ('stillwater-support', 'operations-assistant', 'Project coordination'),
  ('stillwater-support', 'operations-assistant', 'Spreadsheet analysis')
) AS f (org_slug, job_slug, skill_name)
JOIN inclusive_jobs.organizations AS o ON o.slug = f.org_slug
JOIN inclusive_jobs.jobs AS j ON j.organization_id = o.id AND j.slug = f.job_slug
JOIN inclusive_jobs.skills AS s ON s.name = f.skill_name
ON CONFLICT DO NOTHING;

INSERT INTO inclusive_jobs.job_accessibility_features (job_id, feature_id, status)
SELECT j.id, f.id, CASE
  WHEN f.name = 'Remote work' AND j.work_mode IN ('remote', 'hybrid') THEN 'confirmed'
  WHEN f.name = 'Remote work' THEN 'unavailable'
  WHEN f.name = 'Flexible working hours' AND j.employment_type = 'part_time' THEN 'confirmed'
  ELSE 'unknown'
END
FROM inclusive_jobs.jobs AS j
JOIN inclusive_jobs.organizations AS o ON o.id = j.organization_id
CROSS JOIN inclusive_jobs.accessibility_features AS f
WHERE o.slug IN ('bridgework-studio', 'openpath-collective', 'cleargrain-analytics', 'stillwater-support')
  AND f.name IN ('Remote work', 'Flexible working hours', 'Wheelchair access')
ON CONFLICT DO NOTHING;

WITH inserted AS (
  INSERT INTO inclusive_jobs.applications (seeker_id, job_id)
  SELECT p.user_id, j.id
  FROM (VALUES
    ('candidate-a@example.invalid', 'bridgework-studio', 'frontend-developer'),
    ('candidate-b@example.invalid', 'cleargrain-analytics', 'junior-data-analyst')
  ) AS f (email, org_slug, job_slug)
  JOIN inclusive_jobs.users AS u ON u.email = f.email
  JOIN inclusive_jobs.seeker_profiles AS p ON p.user_id = u.id
  JOIN inclusive_jobs.organizations AS o ON o.slug = f.org_slug
  JOIN inclusive_jobs.jobs AS j ON j.organization_id = o.id AND j.slug = f.job_slug
  ON CONFLICT (seeker_id, job_id) DO NOTHING
  RETURNING id, seeker_id, status
), history AS (
  INSERT INTO inclusive_jobs.application_status_history (application_id, changed_by_user_id, status)
  SELECT id, seeker_id, status FROM inserted
)
INSERT INTO inclusive_jobs.notifications (user_id, event_key, message)
SELECT seeker_id, 'demo_application:' || id, 'Demo application submitted.' FROM inserted
ON CONFLICT (user_id, event_key) DO NOTHING;
