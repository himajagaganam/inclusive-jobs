-- Opt-in fictional fixtures. Existing titles, identifiers, user accounts and applications are preserved.
UPDATE inclusive_jobs.organizations
SET provider_type = 'ngo'
WHERE slug = 'openpath-collective' AND owner_role = 'ngo' AND provider_type = 'company';

INSERT INTO inclusive_jobs.organizations (owner_user_id, owner_role, name, slug, provider_type)
SELECT u.id, 'employer', fixture.name || ' (Fictional Demo)', fixture.slug, fixture.provider_type
FROM (VALUES
  ('clear-dawn', 'Clear Dawn Home Services', 'household'),
  ('mango-leaf', 'Mango Leaf Kitchen and Stay', 'hospitality'),
  ('open-stage', 'Open Stage Events', 'event_organizer'),
  ('everyday-shelf', 'Everyday Shelf', 'retail'),
  ('copper-thread', 'Copper Thread Workshop', 'small_business'),
  ('handmade-circle', 'Handmade Circle', 'individual'),
  ('learning-lane', 'Learning Lane Centre', 'education'),
  ('route-and-river', 'Route and River Supply', 'company'),
  ('daylight-care', 'Daylight Care Centre', 'other'),
  ('wordbridge', 'Wordbridge Projects', 'freelance_client')
) AS fixture (slug, name, provider_type)
JOIN inclusive_jobs.users AS u ON u.email = fixture.slug || '@example.invalid'
ON CONFLICT DO NOTHING;

INSERT INTO inclusive_jobs.jobs (
  organization_id, slug, title, location, description, responsibilities, category, education_level,
  qualifications, employment_type, work_mode, work_schedule, salary_frequency, min_years_experience,
  vacancies, application_deadline, salary_min, salary_max, salary_currency, training_available,
  publication_status, published_at, is_demo
)
SELECT o.id, f.slug, f.title, f.city, f.responsibilities, f.responsibilities, f.category, f.education,
       f.qualifications, f.employment_type, f.work_mode, f.schedule, f.frequency, f.experience,
       f.vacancies, now() + f.deadline_days * interval '1 day', f.pay_min, f.pay_max, 'INR',
       f.training, 'published', now(), true
FROM (VALUES
  ('clear-dawn', 'household', 'housekeeping-assistant', 'Housekeeping Assistant', 'Kochi', 'Prepare rooms and restock linens using a written checklist.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'full_time', 'on_site', 'Day shift; schedule agreed before start', 'month', 1, 1, 45, 8000, 12000, true),
  ('clear-dawn', 'household', 'laundry-and-linen-helper', 'Laundry and Linen Helper', 'Pune', 'Sort linens, operate standard machines and label completed loads.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'part_time', 'on_site', 'Day shift; schedule agreed before start', 'month', 0, 2, 45, 8250, 12400, true),
  ('clear-dawn', 'household', 'home-meal-preparation-assistant', 'Home Meal Preparation Assistant', 'Bengaluru', 'Prepare ingredients and pack meals using an agreed weekly menu.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'full_time', 'on_site', 'Flexible shifts by agreement', 'month', 0, 3, 45, 8500, 12800, false),
  ('mango-leaf', 'hospitality', 'bakery-prep-assistant', 'Bakery Prep Assistant', 'Hyderabad', 'Measure ingredients, label batches and follow kitchen hygiene routines.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'full_time', 'on_site', 'Day shift; schedule agreed before start', 'month', 0, 4, 45, 8750, 13200, true),
  ('mango-leaf', 'hospitality', 'hotel-reservations-assistant', 'Hotel Reservations Assistant', 'Kochi', 'Confirm bookings and answer guest questions by email or phone.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'apprenticeship', 'on_site', 'Day shift; schedule agreed before start', 'month', 0, 1, 45, 9000, 13600, true),
  ('mango-leaf', 'hospitality', 'catering-service-coordinator', 'Catering Service Coordinator', 'Chennai', 'Prepare event orders and coordinate delivery with the kitchen team.', 'vocational', 'Relevant vocational training or equivalent practical experience.', 'full_time', 'on_site', 'Day shift; schedule agreed before start', 'month', 1, 2, 45, 9250, 14000, false),
  ('open-stage', 'arts', 'community-event-musician', 'Community Event Musician', 'Bengaluru', 'Prepare and perform a short set at scheduled community events.', 'school', 'School education or equivalent practical experience.', 'full_time', 'on_site', 'Day shift; schedule agreed before start', 'month', 0, 3, 45, 9500, 14400, true),
  ('open-stage', 'arts', 'theatre-props-assistant', 'Theatre Props Assistant', 'Kolkata', 'Label and organize props and follow the production team’s setup plan.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'part_time', 'on_site', 'Day shift; schedule agreed before start', 'month', 0, 4, 45, 9750, 14800, true),
  ('open-stage', 'arts', 'event-exhibition-assistant', 'Event Exhibition Assistant', 'Mumbai', 'Arrange display materials and support artists during exhibition setup.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'full_time', 'on_site', 'Day shift; schedule agreed before start', 'month', 0, 1, 45, 10000, 15200, false),
  ('everyday-shelf', 'retail', 'shop-floor-associate', 'Shop Floor Associate', 'Hyderabad', 'Help customers locate products and maintain clear shelf labels.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'full_time', 'on_site', 'Flexible shifts by agreement', 'month', 0, 2, 45, 10250, 15600, true),
  ('everyday-shelf', 'retail', 'online-order-picker', 'Online Order Picker', 'Pune', 'Match online orders against stock and prepare items for collection.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'part_time', 'on_site', 'Day shift; schedule agreed before start', 'month', 1, 3, 45, 10500, 16000, true),
  ('everyday-shelf', 'retail', 'sales-counter-assistant', 'Sales Counter Assistant', 'Ahmedabad', 'Record sales, issue receipts and assist with stock checks.', 'vocational', 'Relevant vocational training or equivalent practical experience.', 'full_time', 'on_site', 'Day shift; schedule agreed before start', 'month', 0, 4, 45, 10750, 16400, false),
  ('copper-thread', 'trades', 'furniture-repair-apprentice', 'Furniture Repair Apprentice', 'Kochi', 'Assist with inspection, preparation and finishing under a supervisor.', 'higher', 'Relevant higher education or equivalent professional experience.', 'apprenticeship', 'on_site', 'Day shift; schedule agreed before start', 'month', 0, 1, 45, 11000, 16800, true),
  ('copper-thread', 'trades', 'bicycle-service-assistant', 'Bicycle Service Assistant', 'Bengaluru', 'Help document service orders and carry out supervised cycle checks.', 'school', 'School education or equivalent practical experience.', 'part_time', 'on_site', 'Day shift; schedule agreed before start', 'month', 0, 2, 45, 11250, 17200, true),
  ('copper-thread', 'trades', 'electrical-workshop-trainee', 'Electrical Workshop Trainee', 'Chennai', 'Label parts and assist a qualified technician with bench preparation.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'full_time', 'on_site', 'Day shift; schedule agreed before start', 'month', 0, 3, 45, 11500, 17600, false),
  ('handmade-circle', 'crafts', 'tailoring-and-alterations-assistant', 'Tailoring and Alterations Assistant', 'Surat', 'Measure garments, prepare templates and complete basic alterations.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'full_time', 'on_site', 'Day shift; schedule agreed before start', 'month', 1, 4, 45, 11750, 18000, true),
  ('handmade-circle', 'crafts', 'textile-finishing-assistant', 'Textile Finishing Assistant', 'Jaipur', 'Inspect seams, attach labels and prepare finished textiles for dispatch.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'part_time', 'on_site', 'Flexible shifts by agreement', 'month', 0, 1, 45, 12000, 18400, true),
  ('handmade-circle', 'crafts', 'handicraft-assembly-worker', 'Handicraft Assembly Worker', 'Kolkata', 'Assemble products from sample patterns and record completed batches.', 'vocational', 'Relevant vocational training or equivalent practical experience.', 'full_time', 'on_site', 'Day shift; schedule agreed before start', 'month', 0, 2, 45, 12250, 18800, false),
  ('learning-lane', 'education', 'library-programme-assistant', 'Library Programme Assistant', 'Chennai', 'Prepare materials and support small-group reading sessions.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'full_time', 'on_site', 'Day shift; schedule agreed before start', 'month', 0, 3, 45, 12500, 19200, true),
  ('learning-lane', 'education', 'vocational-workshop-facilitator', 'Vocational Workshop Facilitator', 'Hyderabad', 'Plan practice activities and provide written instructions to learners.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'part_time', 'on_site', 'Day shift; schedule agreed before start', 'month', 0, 4, 45, 12750, 19600, true),
  ('learning-lane', 'education', 'learning-materials-assistant', 'Learning Materials Assistant', 'Mysuru', 'Format class notes and prepare accessible practice worksheets.', 'school', 'School education or equivalent practical experience.', 'apprenticeship', 'on_site', 'Day shift; schedule agreed before start', 'month', 1, 1, 45, 13000, 20000, false),
  ('route-and-river', 'logistics', 'warehouse-inventory-assistant', 'Warehouse Inventory Assistant', 'Pune', 'Scan stock, reconcile counts and document damaged items.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'full_time', 'on_site', 'Day shift; schedule agreed before start', 'month', 0, 2, 45, 13250, 20400, true),
  ('route-and-river', 'logistics', 'packaging-line-assistant', 'Packaging Line Assistant', 'Ahmedabad', 'Pack and label products using quality checklists.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'part_time', 'on_site', 'Day shift; schedule agreed before start', 'month', 0, 3, 45, 13500, 20800, true),
  ('route-and-river', 'logistics', 'dispatch-records-assistant', 'Dispatch Records Assistant', 'Mumbai', 'Record dispatches and share shipment updates with coordinators.', 'vocational', 'Relevant vocational training or equivalent practical experience.', 'full_time', 'on_site', 'Flexible shifts by agreement', 'month', 0, 4, 45, 13750, 21200, false),
  ('daylight-care', 'healthcare', 'clinic-reception-assistant', 'Clinic Reception Assistant', 'Bengaluru', 'Book appointments and direct visitors without giving medical advice.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'full_time', 'on_site', 'Day shift; schedule agreed before start', 'month', 0, 1, 45, 14000, 21600, true),
  ('daylight-care', 'healthcare', 'non-clinical-patient-records-assistant', 'Non-clinical Patient Records Assistant', 'Kochi', 'File records and follow staff instructions for privacy and access.', 'higher', 'Relevant higher education or equivalent professional experience.', 'part_time', 'on_site', 'Day shift; schedule agreed before start', 'month', 1, 2, 45, 14250, 22000, true),
  ('daylight-care', 'healthcare', 'clinic-supplies-assistant', 'Clinic Supplies Assistant', 'Hyderabad', 'Check stock levels and communicate restocking needs to staff.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'full_time', 'on_site', 'Day shift; schedule agreed before start', 'month', 0, 3, 45, 14500, 22400, false),
  ('learning-lane', 'administration', 'office-records-assistant', 'Office Records Assistant', 'Bengaluru', 'Index documents and update simple office registers.', 'school', 'School education or equivalent practical experience.', 'full_time', 'on_site', 'Day shift; schedule agreed before start', 'month', 0, 4, 45, 14750, 22800, true),
  ('route-and-river', 'administration', 'invoice-processing-trainee', 'Invoice Processing Trainee', 'Chennai', 'Check invoice references and enter approved corrections.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'apprenticeship', 'on_site', 'Day shift; schedule agreed before start', 'month', 0, 1, 45, 15000, 23200, true),
  ('everyday-shelf', 'customer_service', 'customer-chat-associate', 'Customer Chat Associate', 'Remote', 'Answer order questions in writing and escalate unresolved issues.', 'vocational', 'Relevant vocational training or equivalent practical experience.', 'full_time', 'remote', 'Day shift; schedule agreed before start', 'month', 0, 2, 45, 15250, 23600, false),
  ('mango-leaf', 'customer_service', 'guest-feedback-assistant', 'Guest Feedback Assistant', 'Kochi', 'Record feedback and route follow-up requests to guest services.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'full_time', 'on_site', 'Flexible shifts by agreement', 'month', 1, 3, 45, 15500, 24000, true),
  ('wordbridge', 'technology', 'website-content-assistant', 'Website Content Assistant', 'Remote', 'Update page copy and check links and heading order.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'part_time', 'remote', 'Day shift; schedule agreed before start', 'month', 0, 4, 45, 15750, 24400, true),
  ('wordbridge', 'technology', 'accessibility-qa-trainee', 'Accessibility QA Trainee', 'Remote', 'Follow keyboard testing checklists and write clear bug reports.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'full_time', 'remote', 'Day shift; schedule agreed before start', 'month', 0, 1, 45, 16000, 24800, false),
  ('wordbridge', 'freelance', 'freelance-audio-transcriber', 'Freelance Audio Transcriber', 'Remote', 'Transcribe project recordings and mark portions that are unclear.', 'none', 'No formal education required. Follow the task checklist and ask for clarification when needed.', 'freelance', 'remote', 'Day shift; schedule agreed before start', 'project', 0, 2, 45, 16250, 25200, true),
  ('open-stage', 'freelance', 'weekend-event-set-up-assistant', 'Weekend Event Set-up Assistant', 'Mumbai', 'Prepare event supplies and check them against a packing list.', 'school', 'School education or equivalent practical experience.', 'temporary', 'on_site', 'Day shift; schedule agreed before start', 'day', 0, 0, 45, 16500, 25600, true),
  ('clear-dawn', 'other', 'community-garden-assistant', 'Community Garden Assistant', 'Pune', 'Water plants and maintain a small shared garden on a scheduled rota.', 'vocational', 'Relevant vocational training or equivalent practical experience.', 'full_time', 'on_site', 'Day shift; schedule agreed before start', 'month', 1, 4, -3, 16750, 26000, false)
) AS f (provider_slug, category, slug, title, city, responsibilities, education,
        qualifications, employment_type, work_mode, schedule, frequency, experience,
        vacancies, deadline_days, pay_min, pay_max, training)
JOIN inclusive_jobs.organizations AS o ON o.slug = f.provider_slug
ON CONFLICT (organization_id, slug) DO NOTHING;

UPDATE inclusive_jobs.jobs AS j
SET is_demo = true, category = f.category
FROM inclusive_jobs.organizations AS o,
(VALUES
  ('frontend-developer', 'technology'), ('qa-analyst', 'technology'), ('ux-intern', 'technology'),
  ('community-coordinator', 'administration'), ('grant-assistant', 'administration'), ('workshop-facilitator', 'education'),
  ('junior-data-analyst', 'technology'), ('database-intern', 'technology'), ('reporting-specialist', 'administration'),
  ('support-associate', 'customer_service'), ('documentation-editor', 'freelance'), ('operations-assistant', 'administration')
) AS f (slug, category)
WHERE j.organization_id = o.id AND j.slug = f.slug AND NOT j.is_demo
  AND o.slug IN ('bridgework-studio', 'openpath-collective', 'cleargrain-analytics', 'stillwater-support');

INSERT INTO inclusive_jobs.job_accessibility_features (job_id, feature_id, status)
SELECT j.id, f.id,
  CASE WHEN f.name = 'Remote work' THEN
    CASE WHEN j.work_mode = 'remote' THEN 'confirmed' ELSE 'unavailable' END
  WHEN f.name = 'Flexible working hours' AND j.work_schedule LIKE 'Flexible%' THEN 'confirmed'
  ELSE 'unknown' END
FROM inclusive_jobs.jobs AS j
CROSS JOIN inclusive_jobs.accessibility_features AS f
WHERE j.is_demo AND j.work_schedule IS NOT NULL
  AND f.name IN ('Remote work', 'Flexible working hours', 'Wheelchair access')
ON CONFLICT DO NOTHING;
