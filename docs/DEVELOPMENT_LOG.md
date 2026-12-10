# Development log

## Stage 1

Created the React landing page, the Express health endpoint, a development proxy, a root npm workspace and an automated HTTP test. Database, authentication, integrations and deployment are planned for later stages.

## Verification

- Node.js 24.14.0, npm 11.9.0 and Git 2.50.1.windows.1 were available.
- The initial npm attempt was limited to cache. A registry-enabled retry installed 171 packages, generated the lockfile and reported zero vulnerabilities.
- The restricted environment blocked subprocess creation. With subprocess permission, the health test passed and the frontend production build succeeded.
- Both development servers started. The frontend served its HTML and landing component. Direct and proxied health requests returned HTTP 200 with `{"status":"ok"}`.
- An unknown API route returned HTTP 404 and malformed JSON returned HTTP 400.
- Git ignore rules excluded local environment files, dependency and build directories, logs and editor settings. The example environment file remained visible to Git.

## Stage 2

Added the PostgreSQL pool, database health route, public jobs routes, a guarded baseline migration and an opt-in demo seed. The schema defines 16 application tables and one migration tracking table. The seed defines 4 fictional organizations, 12 jobs, 16 skills, 8 accessibility categories, 2 candidates, 2 applications and 2 notifications.

- The backend suite passed 2 tests with 0 failures. The frontend production build succeeded.
- The configured PostgreSQL server returned code 28P01, which indicates rejected credentials. Database connectivity, target confirmation, migration, seed and live row counts remain unverified. No database writes were run.
- With the configured connection, process health returned HTTP 200, database health returned HTTP 503, and jobs returned sanitized HTTP 500 errors. An invalid job ID returned HTTP 400 before querying PostgreSQL.
- The integration command stopped at its preflight check because no separate test target was configured. Successful job reads, missing job handling and application uniqueness still require the isolated database test.
- Git excludes the local environment file. The example environment file contains placeholders.

### Stage 2 completion verification

- The configured Neon connection succeeded. The connected database matched the database named by the configured URL, and the client TLS session verified the server certificate. The configured Neon branch is named production and serves as the development target by project designation.
- Migration 001 created 16 application tables and one migration tracking table. A second run reported that the baseline was already applied.
- Both opt-in seed runs completed. All 17 table counts and row contents matched between runs. Counts were 6 users, 2 seeker profiles, 4 organizations, 16 skills, 12 jobs, 24 job-skill links, 8 accessibility categories, 36 job accessibility links, 2 applications, 2 application history rows, 2 notifications and 1 migration record. Seeker skills, seeker accessibility needs, accommodation requests, saved jobs and audit logs had zero rows.
- Both health endpoints, the jobs list and a job details request returned HTTP 200. An invalid job ID returned HTTP 400 and a nonexistent job returned HTTP 404.
- The isolated PostgreSQL test schema rejected a duplicate application with SQLSTATE 23505 on the application uniqueness constraint. The test rolled back its transaction and confirmed the schema was gone.
- The backend suite and integration suite each passed 2 tests with 0 failures and 0 skips. The frontend production build succeeded. Git confirmed the local backend environment file is ignored and untracked.

## Stage 3

- Added transactional registration for seekers, employers and NGOs, bcrypt login, expiring JWT cookie sessions, logout, and reusable database-backed account, role and organization verification checks.
- Added React authentication context, accessible login and registration forms, protected routes, an unauthorized page and four dashboard placeholders.
- Migration 002 added the nullable full-name column without editing the baseline. Neon recorded versions 001 and 002, and a repeat run found no pending migrations. Existing counts remained 6 users, 12 jobs, 4 organizations and 2 applications.
- An initial Neon DNS failure cleared on retry. While it was unresolved, both database suites passed on temporary local PostgreSQL 17 with certificate verification. Both suites subsequently passed on Neon with rollback-only schema tests.
- Node reported 2 backend tests, 2 Stage 2 database tests and 17 authentication tests passed, with 0 failed or skipped. The authentication count includes the parent test and its cases. The frontend production build passed.
- Vite served each frontend route and forwarded health, public jobs, session and logout requests to Express. Frontend verification covered route delivery and proxy responses through HTTP.
- The local development JWT secret was generated without printing it. Git confirmed the environment file is ignored and untracked.

## Stage 4

- Added the public homepage, job discovery and details, employer and NGO guidance, about, support, privacy and a 404 page. The existing authentication screens and four dashboard roles use the shared design system.
- The live list and detail endpoints returned 12 fictional PostgreSQL listings with recorded skills and accessibility statuses. Verified URL-backed keyword and location search, work mode and employment filters, confirmed accessibility filtering, sorting, empty results and invalid or missing job pages.
- Headless Edge at 1440 × 1000 and 390 × 844 verified navigation, registration for all three public roles, password visibility, login success and failure, logout, session restoration, access guards, all four dashboard roles, keyboard skip and Escape controls, and mobile layout reflow. Browser-created accounts used a separate transaction-scoped PostgreSQL schema that rolled back.
- axe reported zero violations in seven audited desktop and mobile views. This was a targeted automated scan and keyboard check. Screenshots are in `docs/screenshots/`.
- All 21 existing automated tests passed with zero failures and zero skips on the successful runs. The authentication suite passed after retrying a transient Neon DNS failure. The frontend production build succeeded.

## Stage 4.1

- Migration 003 expanded job and provider metadata while preserving the existing roles and records. The development database contains 48 fictional listings in 14 categories, 14 providers representing all 11 provider types, 16 accounts, and the original two applications. The availability breakdown was 46 open, one expired and one filled. Twenty-three listings require no formal education and 34 require no prior experience.
- Guarded migration reruns reported no pending work. The opt-in seed ran twice with matching record counts and a matching job-row digest. Isolated tests verified that scheduled, draft, paused, closed, hidden and under-review listings stay outside public reads.
- All 27 automated tests passed with zero failures and zero skips. The frontend production build passed. The localization packages were audited after updating i18next to the patched release, and npm reported zero known vulnerabilities.
- Edge verified English, Telugu and Hindi routes, switching and persistence, source listing language, labeled untranslated fallback, education, experience and availability filtering, and household registration without a company name. Browser-created accounts were rolled back.
- Automated browser checks covered desktop, a 390 px touch viewport and 320 px reflow with 150% text, widest spacing and the preferences dialog. axe reported zero violations in the homepage and dialog for all five themes. Keyboard focus, Escape, preference persistence and reset were checked. Screen-reader and physical-device reviews are still needed.
- Headless Edge reported a recognition API and zero installed voices. Simulated recognition and synthesis verified deliberate start, transcript review, typed fallback and read-aloud controls. Physical microphone recognition and audible playback were not verified.
- Screenshots are available in `docs/screenshots/stage-4.1/`.

## Stage 5

- Employers and NGOs can create and preview private drafts, maintain their provider profiles, submit jobs after verification, and edit, pause, reopen or close their own listings. Administrators verify providers and review listings separately. Approved, eligible jobs appear in the same PostgreSQL discovery API used by seekers.
- Added seeker profile editing, persistent saved jobs, provider moderation notifications, account suspension and restoration, and administrator audit activity. Saved listings retain a public title snapshot while new edits are private.
- Neon recorded migrations 004 and 005. Repeat migration reported no pending changes. The development database still contains 48 jobs, 14 providers, 16 accounts and two applications. It has no administrator account. The opt-in development bootstrap is documented in the README.
- The backend, frontend, database, authentication and marketplace suites reported 28 passing tests with zero failures or skips on successful runs. An expired-job regression test passed after retrying a transient Neon DNS failure. The production build succeeded.
- Headless Edge verified separate provider, administrator and seeker sessions through registration, preview, draft, verification, moderation, public discovery, saving, pause, reopening, editing, re-approval and closure. It also checked mobile profile persistence and Telugu and Hindi provider screens. axe reported zero violations in four audited views. Browser and API test data were rolled back.

## Stage 6

- Migration 006 applied on Neon and reran as a no-op. Existing records were preserved. The migration adds recruitment fields, scheduled interviews, NGO consent and suggestions, categorized reports and structured notification events.
- Separate Edge browser sessions verified nontechnical job creation and publication, seeker discovery, confirmed submission without attachments, persistence across reopening, duplicate rejection, shared accommodations and provider response, shortlisting, scheduling and rescheduling, selection, an accepted offer, and the live vacancy count changing from two to one. The candidate and provider dashboards reflected the result. The run also checked notification read state, unrelated account denial, NGO consent and revocation, and refusal of new applications after closure.
- The isolated Neon API suite verified status transitions, withdrawal, accommodation decline leaving the application active, consent and ownership restrictions, notification privacy, and two concurrent acceptances of the final vacancy. One acceptance succeeded and the second returned HTTP 409. Isolated test schemas were removed.
- Final successful automated runs reported 29 tests passed, zero failed and zero skipped across backend, frontend, database, authentication, marketplace and recruitment suites. A transient Neon DNS failure passed on retry. The production build passed with route-level code splitting.
- Edge verified keyboard confirmation, withdrawal dialog focus return, mobile reflow, high contrast and increased text, and English, Telugu and Hindi candidate recruitment screens. Four targeted axe scans found zero violations. Screenshots are in `docs/screenshots/stage-6/`.
- Résumé attachments, external notification channels, external calendars and advanced voice remain unimplemented. Screen-reader and native-speaker reviews remain outstanding.

## 2026-12-09 — Stage 7 accessibility and three-language scope

- Limited the interface and assistant to English (India), Telugu and Hindi. Preserved legacy saved language preferences and employer-written listing text.
- Added independent letter and word spacing, text scaling through 200%, mobile reflow changes, accessibility guidance, a typed and optional speech assistant, guided job discovery and optional introduction dictation.
- Kept assistant commands on approved routes and existing authorized reads. Sensitive writes still require explicit form confirmation. No schema migration or speech-provider dependency was added.
- Automated checks reported 33 passed, 0 failed and 0 skipped. The initial authentication DNS failure passed on retry. The production build succeeded with a chunk-size warning.
- See [the accessibility testing record](ACCESSIBILITY_TESTING.md) for browser results and pending manual verification.

## Stage 8 explainable matching and analytics

- Added deterministic, weighted recommendations and private score explanations for eligible published jobs. Added role-specific PostgreSQL analytics and wired the dashboard and assistant in English, Telugu and Hindi.
- Isolated database coverage includes music, housekeeping, hospitality, tailoring, retail and software roles, updated preferences, unavailable listings, cold-start output, ownership, offer acceptance and NGO consent revocation.
- Separate Edge sessions verified recommendation explanations, profile changes, saving, assistant commands and four role analytics dashboards. Five targeted axe scans reported zero violations. A high-contrast administrator view at 390 pixels and 150% application text reflowed without horizontal scrolling. Screenshots are in docs/screenshots/stage-8.
- The final automated tally was 38 passed, zero failed and zero skipped. The database suite passed after a transient Neon DNS retry. The production build completed and Vite warned about its 533.77 kB initial chunk. Stage 10 can evaluate deferring locale bundles and splitting shared frontend libraries.
- No migration or new dependency was required. Employer preferred-skill tags are not stored separately. Current analytics measure live states and recorded timestamps. Full native-speaker and screen-reader review remain pending.

## Stage 9 WhatsApp assistance

- The credential-free preview and optional Cloud adapter share the existing deterministic intent parser and query eligible PostgreSQL jobs. Three-language menus, paginated discovery, job details and secure website handoffs are available. Application status, submission and NGO consent remain on the authenticated website.
- Added migration 007 for expiring, hashed Cloud delivery and conversation state. It was exercised in isolated Neon schemas. The development database was left unchanged. The preview does not depend on migration 007.
- The mock webhook suite verified the verification challenge, raw-body signatures, duplicate delivery suppression, rate limits, unsupported input, expiry and transport failure behavior. It also checked that the preview cannot trigger the transport. A transient Neon DNS failure passed on retry.
- Automated suites passed 45 tests with zero failures and zero skips. The production build passed with a Vite initial-chunk size warning.
- The local Cloud integration and click-to-chat support remain unconfigured. Live Meta delivery and screen-reader testing remain pending. See [WhatsApp assistance](WHATSAPP.md) for configuration and retention details.
- Edge verified English, Telugu and Hindi searches, job details, keyboard submission from the preview, loading and error recovery, and the authenticated application and provider recruitment handoff. Axe reported zero violations in the two audited preview states. The 320-pixel high-contrast view with 200% text reflowed without horizontal scrolling.

## Stage 10 final verification and production readiness

- Added single-service Express production hosting, Render configuration and a deployment guide. API JSON errors remain separate from SPA navigation. Increased public job read protection and limited household and individual job locations to recognized cities in public and recruitment responses.
- Split locale dictionaries and lazy-loaded dashboard views. The initial JavaScript entry fell from 545.40 kB to 377.69 kB minified. English now loads as a separate 57.52 kB dictionary. Vite's bundle size warning cleared.
- Applied migration 007 to the confirmed Neon development database, confirmed it was tracked, and verified the repeat run made no changes. The job count remained 48. Repeat demo seeding was verified only in an isolated schema. Read-only plans did not justify adding indexes.
- The isolated cross-account Edge journey and a separate end-to-end keyboard application both passed. Real 200% Edge tab zoom and 200% in-app text were verified separately. The final responsive sweep found no horizontal overflow on the seven sampled public routes at five widths. Eleven targeted axe scans returned zero violations.
- Automated totals were 46 passed, zero failed and zero skipped. Production and full npm audits reported zero known vulnerabilities. Simulated speech and WhatsApp mock transport were verified. Live Render deployment, live Meta messaging, native-speaker review, physical speech and screen-reader testing remain pending.

## 2026-12-10 — Stage 10.1 accessible résumé builder

- Added a protected seven-step seeker wizard with private PostgreSQL drafts, reviewed profile import, three templates, an independent document language, and browser Print / Save as PDF. Tracked migration 008 on the confirmed Neon development database.
- Edge verified keyboard-only creation, mobile reflow at 320 px with 200% text and high contrast, multilingual previews and confirmed deletion. Two targeted axe scans reported zero violations. Four A4 exports were visually inspected and checked for selectable English, Telugu and Hindi text, including a two-page résumé.
- Retained the lazy-loaded route and locale dictionaries. Existing applications continue to work without résumé attachments. Resume sharing is deferred, and Stage 11 deployment is paused.
- The automated suites reported 50 passed, zero failed and zero skipped after the development seed check was updated to allow additional legitimate accounts. Isolated ownership tests verified persistence after logout and rejected cross-account reads, edits and deletes.

## 2026-12-10 — Stage 10.2 WhatsApp application notifications

- Added phone ownership verification with an expiring inbound challenge, consent and categories, three documentable notification languages, update and unlink actions, and STOP handling. Full phone numbers remain encrypted and the settings API shows only the final four digits.
- Recruitment now writes eligible notifications to a persistent outbox in the source transaction. A separate worker sends approved templates after commit, retries explicit rate-limit responses, and updates delivery state from signed webhooks. Mock transport acknowledgments alone did not mark a message delivered.
- Migration 009 was applied and tracked on the confirmed Neon development database. Repeating it applied no changes. The isolated PostgreSQL workflow covered all requested recruitment events, correct recipients, disabled and unverified restrictions, language and category settings, rollback, deduplication, retry and permanent failure behavior.
- Edge verified mock linking, explicit consent, saved preferences, disable and unlink, and the application route after sign-in. Axe reported zero violations in the targeted settings scan. The production build succeeded. Meta templates and live delivery remain unverified. Deployment remains paused.

## Stage 11 preparation

Prepared Stage 11 repository documentation and the Free Render Blueprint, with WhatsApp disabled. Added explicit Neon hostname and database confirmation for guarded production maintenance. Reviewed local history for common credential patterns. No remote is configured, and public publication, provisioning and deployment await owner approval.
