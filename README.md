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
