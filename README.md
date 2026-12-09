# InclusiveJobs

**Talent Beyond Barriers**

InclusiveJobs is an accessible employment platform in development for job seekers with disabilities, inclusive employers and NGOs. The project includes a public jobs website, role-specific dashboards, Express health endpoints, and PostgreSQL-backed read-only jobs endpoints.

## Local development

Use Node.js 24 and npm 11. From the repository root, run:

```sh
npm install
npm run dev
```

Open the frontend at http://127.0.0.1:5173. The API health endpoint is available directly at http://127.0.0.1:5000/api/health and through Vite at http://127.0.0.1:5173/api/health.

The backend defaults to port 5000. To set environment variables locally, copy `backend/.env.example` to `backend/.env`. If you change the backend port, update the target in `frontend/vite.config.js` for local development.

Run `npm test` for the backend API tests and `npm run build` to generate `frontend/dist/`. If PowerShell blocks `npm.ps1`, run the same commands with `npm.cmd`.

## Project documentation

- [Project blueprint](docs/PROJECT_BLUEPRINT.md)
- [Technology stack](docs/TECH_STACK_EXPLAINED.md)
- [Development log](docs/DEVELOPMENT_LOG.md)
- [Code walkthrough](docs/CODE_WALKTHROUGH.md)
- [Interview questions](docs/INTERVIEW_QUESTIONS.md)

## Stage 2 database setup

1. Copy `backend/.env.example` to `backend/.env` if needed. Set `DATABASE_URL` to the connection URL from your dedicated Neon development branch and database. Keep the local environment file private.
2. Run `npm run db:check` to verify the connection. Confirm the branch in Neon and set `INCLUSIVE_JOBS_DEV_DATABASE` to its database name.
3. Run `npm run db:migrate` to apply pending migrations in the `inclusive_jobs` schema. Running it again checks the recorded checksums and skips applied migrations. The tool rejects unrelated tables and unexpected schema contents.
4. For fictional demo data, set `INCLUSIVE_JOBS_SEED_DEMO=true` and supply a local `DEMO_ACCOUNT_PASSWORD` of 12 to 72 UTF-8 bytes. Run `npm run db:seed`. Remove the password and disable the opt-in when done. Re-running the seed preserves existing rows.
5. Run `npm run dev` and see the [API guide](docs/API_GUIDE.md) for public job requests.

Use `npm test` for checks that work without a configured database. Run `npm run db:test` against the seeded development database. Its write checks create a uniquely named schema inside a PostgreSQL transaction, test seed repeatability and duplicate application rejection, then roll back the entire schema. The API checks read through the normal Express routes against the seeded development tables.

- [Database design and ER diagram](docs/DATABASE_DESIGN.md)
- [Architecture](docs/ARCHITECTURE.md)
- [API guide](docs/API_GUIDE.md)

## Stage 3 authentication

Set `JWT_SECRET` and `AUTH_TRUSTED_ORIGINS` in the ignored `backend/.env`, then run `npm run db:migrate` and `npm run dev`. Open `http://127.0.0.1:5173/register` or `http://127.0.0.1:5173/login`. Public signup supports seekers, employers and NGOs.

Use `npm run auth:test` for real PostgreSQL authentication tests against an isolated, rollback-only schema. The command also checks the public job API against the seeded development tables. See [authentication](docs/AUTHENTICATION.md) for cookies, CSRF protection, environment settings and deployment requirements.

## Stage 4 public frontend

Open `/` for the public homepage, `/jobs` to search and filter live PostgreSQL listings, and `/jobs/:id` for requirements and reported accessibility. Job filters are held in the URL, so searches can be shared. Listings labeled as fictional demos are examples. Job applications and WhatsApp recruitment are planned.

- [Design system](docs/UI_DESIGN_SYSTEM.md)
- [Accessibility foundation](docs/ACCESSIBILITY.md)
- [Image and icon sources](docs/ASSETS.md)

## Stage 4.1 universal marketplace

Browse a 14-category job marketplace with education, experience, workplace accessibility and open-vacancy filters. Provider registration supports individuals and households as well as organizations. Use the header controls to switch between English, Telugu and Hindi, or adjust accessibility preferences.

Existing development databases require migration 003 before running the expanded fictional seed. Use the guarded `npm run db:migrate` and opted-in `npm run db:seed` commands described above. Run `npm run test:frontend` for localization resource and voice capability tests.

- [Product vision](docs/PRODUCT_VISION.md)
- [Feature roadmap](docs/FEATURE_ROADMAP.md)
- [Localization](docs/LOCALIZATION.md)
- [Voice assistance](docs/VOICE_ASSISTANT.md)

## Stage 5 dynamic marketplace

Apply migrations 004 and 005 with the guarded `npm run db:migrate` command, then start the development servers with `npm run dev`. Employer and NGO dashboards let owners create, preview, edit and manage jobs. A verified provider can submit a draft. An administrator must approve the listing before a separate seeker sees it on `/jobs`. Seekers can update a private profile and save or remove jobs.

To bootstrap a development administrator, confirm the target database as documented above, set `INCLUSIVE_JOBS_CREATE_ADMIN=true`, and supply `ADMIN_DISPLAY_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` privately in the invoking shell environment. Run `npm run admin:create`. The command refuses production mode and leaves any existing account unchanged. Remove the temporary password and opt-in variables from the shell afterward. Public registration continues to prohibit the administrator role.

Run `npm run marketplace:test` for the provider → admin → seeker lifecycle on a rollback-only PostgreSQL schema. See [job lifecycle](docs/JOB_LIFECYCLE.md) for the exact transitions and public visibility rules.

## Stage 6 recruitment

Run the guarded migration command to apply migration 006. Existing approved jobs and Stage 5 dashboards continue to operate. A live job needs a verified provider, listing approval, a future deadline, and remaining vacancies. Use the seeker application preview and provider recruitment dashboard to conduct recruitment.

Run `npm run recruitment:test` to verify ownership, accommodation sharing, consent revocation, and concurrent acceptance of the final vacancy in a temporary PostgreSQL schema.

- [User guide](docs/USER_GUIDE.md)
- [Application workflow and vacancy accounting](docs/APPLICATION_WORKFLOW.md)
- [Recruitment guide](docs/RECRUITMENT_GUIDE.md)
- [Accommodation requests](docs/ACCOMMODATIONS.md)
- [NGO assistance](docs/NGO_ASSISTANCE.md)

## Stage 7 accessibility and localization

The Stage 7 interface supports English (India), Telugu and Hindi. Use Accessibility settings to combine themes, text sizing up to 200%, spacing and reduced motion. Open Job assistant for typed commands, guided search or optional browser speech. See [accessibility](docs/ACCESSIBILITY.md), [localization](docs/LOCALIZATION.md) and the [assistant guide](docs/VOICE_ASSISTANT.md).

## Stage 8 recommendations and analytics

Candidates can open Recommended for you or ask the assistant to show recommendations. Each role has an Analytics view. Run npm.cmd run matching:test for the isolated PostgreSQL verification. See [the recommendation guide](docs/RECOMMENDATION_ENGINE.md) and [analytics definitions](docs/ANALYTICS_GUIDE.md).

## Stage 9 WhatsApp assistance

Open WhatsApp preview in the footer to search real jobs in English, Telugu or Hindi. No messaging credentials are required. Run npm.cmd run whatsapp:test for isolated mock-transport coverage. The [WhatsApp guide](docs/WHATSAPP.md) covers optional live setup.

## Stage 10 production readiness

Use the [deployment guide](docs/DEPLOYMENT.md) to configure the single Express service on Render with Neon. The [release verification record](docs/RELEASE_VERIFICATION.md) covers browser checks, security, bundle size and remaining manual verification.
