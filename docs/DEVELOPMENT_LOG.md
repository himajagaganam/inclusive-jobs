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
