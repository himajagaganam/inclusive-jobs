# InclusiveJobs

**Talent Beyond Barriers**

Job seekers with disabilities often have to assess a role without reliable information about workplace accessibility, flexible arrangements or accommodations. InclusiveJobs brings that information into job discovery and gives candidates control over what they share throughout recruitment.

## Features

- Search technical, nontechnical, vocational, domestic and artistic roles. Review confirmed accessibility features and distinguish them from unknown information.
- Get explainable job recommendations based on your skills and preferences. The deterministic algorithm reweights applicable factors and does not use diagnoses or decide who gets hired.
- Build private résumés with a guided wizard, reviewed profile import, three templates and browser **Print / Save as PDF**. Résumé headings can use a different language from the website.
- Track applications, interviews, offers and accommodation requests. In-app notifications work independently of WhatsApp.
- Use a typed assistant, optional browser speech and the credential-free WhatsApp preview. Automatic WhatsApp application alerts support verified numbers, opt-in and localized templates. Live delivery is pending external configuration and verification.
- Switch among **English, Telugu and Hindi**. Combine high contrast, dark or soft themes, 200% text sizing, adjustable spacing and reduced motion.

| Role | What they can do |
| --- | --- |
| Job seeker | Discover, save and apply for jobs, make résumés, and control personal information and alert preferences |
| Employer | Manage listings, review applicants, arrange interviews and respond to accommodation requests |
| NGO | Publish authorized listings and provide employment assistance with candidate consent |
| Administrator | Verify providers, moderate listings, manage account status and review platform analytics |

## Architecture

```mermaid
flowchart LR
  Browser["React · Vite · Tailwind CSS"] --> Express["Express · session and role checks"]
  Express --> Neon[("Neon PostgreSQL")]
  Neon --> Worker["Committed WhatsApp notification outbox"]
  Worker -. Optional .-> WhatsApp["Official WhatsApp Cloud API"]
  WhatsApp -. Signed webhooks .-> Express
```

Express serves the production frontend and its API from one origin. PostgreSQL stores marketplace, recruitment, consent, private résumé and notification records. Authentication uses bcrypt, expiring JWTs in HTTP-only cookies, trusted-origin checks and role- and ownership-scoped access. Production session cookies require HTTPS. [Architecture](docs/ARCHITECTURE.md) · [Database design](docs/DATABASE_DESIGN.md) · [Matching algorithm](docs/MATCHING_ALGORITHM.md)

## Run locally

Use Node.js 24 and npm 11. From the repository root:

```powershell
npm.cmd ci
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
```

Set the **development** Neon URL, JWT secret, trusted origins and confirmed development database name in the ignored `backend/.env`. Keep a separate production database. Then run:

```powershell
npm.cmd run db:check
npm.cmd run db:migrate
npm.cmd run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). For clearly labelled fictional listings, follow the opt-in seed instructions. [Environment variables](docs/ENVIRONMENT_VARIABLES.md) · [Deployment and demo seed](docs/DEPLOYMENT.md)

## Testing and verification

```powershell
npm.cmd test
npm.cmd run test:frontend
npm.cmd run build
```

Database suites are `db:test`, `auth:test`, `marketplace:test`, `recruitment:test`, `matching:test` and `whatsapp:test`. From the root, run `node --env-file=backend/.env --test backend/scripts/resumes.integration.js backend/scripts/whatsapp-notifications.integration.js` for the two newer modules. Use the development database only.

Stage 10 recorded **46 passing tests**, a **30.8% reduction** in the initial JavaScript entry bundle, a complete keyboard-only application journey and actual **200% browser zoom** on job discovery. Later local verification covered private résumés, selectable multilingual A4 PDFs and mocked notification delivery. [Release verification](docs/RELEASE_VERIFICATION.md)

## Screenshots

| Résumé preview | WhatsApp notification settings |
| --- | --- |
| ![Private résumé preview](docs/screenshots/stage-10.1/resume-preview.png) | ![WhatsApp notification preferences](docs/screenshots/stage-10.2/whatsapp-notification-settings.png) |

[Job discovery at 200% browser zoom](docs/screenshots/stage-10/true-browser-zoom.png) · [Mobile application tracking](docs/screenshots/stage-10/candidate-tracking-mobile.png)

## Deployment and limitations

The repository includes a single Render Free web-service Blueprint using Neon. Public deployment is pending verification. Résumé sharing with applications is deferred. Screen-reader and native-speaker review, live WhatsApp delivery and formal accessibility conformance remain unverified. [Deployment guide](docs/DEPLOYMENT.md) · [Known limitations](docs/KNOWN_LIMITATIONS.md) · [Feature roadmap](docs/FEATURE_ROADMAP.md)
