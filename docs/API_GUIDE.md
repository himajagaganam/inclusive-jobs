# API guide

In development, send requests to `http://127.0.0.1:5000` or use the Vite proxy at `http://127.0.0.1:5173/api`.

| Request | Success | Failure |
|---|---|---|
| GET /api/health | HTTP 200, `{"status":"ok"}` | Independent of database availability. |
| GET /api/health/db | HTTP 200, `{"status":"ok"}` | HTTP 503, `{"status":"unavailable"}`. |
| GET /api/jobs | HTTP 200, `{"jobs":[]}` when empty. Otherwise returns published jobs with their organizations. | HTTP 500, `{"error":"Internal server error"}` on unexpected errors. |
| GET /api/jobs/:id | HTTP 200 with a `job` object, including `required_skills` and `accessibility_features`. | HTTP 400 for an invalid ID, HTTP 404 for a missing or unpublished job, HTTP 500 on unexpected errors. |

Public job data includes title, description, location, work mode, employment type, experience, salary fields, publication time and organization ID, name and verification status. An accessibility entry contains its feature name and status. Public reads omit candidate profiles, preferences, applications and accommodation requests.

```sh
curl http://127.0.0.1:5000/api/health/db
curl http://127.0.0.1:5000/api/jobs
curl http://127.0.0.1:5000/api/jobs/1
```

## Verified with the Stage 2 demo data

The database-backed Stage 2 checks returned HTTP 200 for both health routes and both job read routes. The list returned 12 published jobs. A job details response included two required skills and three workplace accessibility entries. An invalid ID returned HTTP 400 with `{"error":"Invalid job ID"}`. A nonexistent ID returned HTTP 404 with `{"error":"Job not found"}`.

## Authentication endpoints

Authentication requests use the same-origin API. POST requests require a trusted `Origin` and a JSON content type. Login and registration set an HTTP-only cookie. Send an empty JSON object for logout.

| Request | Input and outcome |
|---|---|
| POST /api/auth/register | Accepts `fullName`, `email`, `password`, `role`, and `organizationName` for employers and NGOs. Returns HTTP 201 and `{ "user": { ... } }`. Invalid fields or roles return HTTP 400, and a duplicate email returns HTTP 409. |
| POST /api/auth/login | Accepts `email` and `password`. Returns HTTP 200 and the safe user record. Unknown accounts, incorrect passwords and disabled accounts return HTTP 401 with the same message. |
| GET /api/auth/me | Returns HTTP 200 with the current user's ID, email, full name, account status, role and organization summary when applicable. Returns HTTP 401 without a valid active session. |
| POST /api/auth/logout | Returns HTTP 204 and clears the session cookie. |
| GET /api/auth/access/:role | Checks the matching seeker, employer, NGO or admin role. Returns HTTP 200 with `{"allowed":true}`, HTTP 401 without a session or HTTP 403 for an insufficient role. |
| GET /api/auth/organization-access | Requires an active employer or NGO account with a verified organization. Returns HTTP 200 on success and HTTP 403 for insufficient permission. |

Mutations reject an untrusted or missing Origin with HTTP 403. Rate-limited login or registration requests receive HTTP 429.

## Stage 4 job discovery fields

The published jobs list now includes `required_skills` and `accessibility_features`, using the same data returned by job details. Both queries use the same published-only selection. The frontend filters the current list locally. Pagination and server-side search are outside this stage.

## Stage 4.1 public job and registration additions

The public projection includes provider type, category, source language, demonstration marker, education, responsibilities, vacancies, deadline, pay period, schedule and training when present. Availability is open, expired or filled. Public reads exclude draft, paused, closed and non-visible jobs. Provider account and contact fields remain private.

Employer registration accepts `providerType` and optional `privateContactEmail`. The existing `organizationName` field now serves as a public provider display name. Individual, household and freelance-client accounts may omit it and use a generic label.

## Stage 5 dashboard APIs

All dashboard endpoints require an active JWT session. Mutations require a trusted Origin and JSON, including an empty object for actions without additional fields.

| Role | Endpoints |
|---|---|
| Employer or NGO | GET /api/employer/jobs, GET /api/employer/jobs/:id, POST /api/employer/jobs, PATCH /api/employer/jobs/:id, POST /api/employer/jobs/:id/{publish,pause,reopen,close}, PUT /api/employer/profile, GET /api/employer/facilities |
| Seeker | GET and PUT /api/seeker/profile, GET /api/seeker/saved-jobs, PUT and DELETE /api/seeker/saved-jobs/:id |
| Administrator | GET /api/admin/overview, POST /api/admin/providers/:id/verification, POST /api/admin/jobs/:id/review, POST /api/admin/users/:id/status |
| Any active account | GET /api/notifications |

The employer publish endpoint submits a draft for review. Administrator approval publishes it. Verification and moderation accept `decision` of `approve` or `reject`. Account status accepts `suspend` or `restore`. The server responds with 400 for invalid fields, 401 for unauthenticated sessions, 403 for insufficient role or verification, 404 for missing or unowned jobs, and 409 for invalid transitions.

## Stage 6 recruitment endpoints

Dashboard routes require an active session and enforce role and ownership. Mutations require trusted-origin JSON.

| Area | Methods and paths |
|---|---|
| Submit | GET /api/jobs/:id/application-preview, POST /api/jobs/:id/applications |
| Seeker tracking | GET /api/seeker/applications, GET /api/seeker/applications/:id, POST /api/seeker/applications/:id/{withdraw,offer-response,reschedule,accommodations}, PATCH /api/seeker/accommodations/:id |
| Job provider | GET /api/employer/applications, GET /api/employer/jobs/:id/applications, GET /api/employer/applications/:id, PATCH /api/employer/applications/:id/status, POST and PATCH /api/employer/applications/:id/interview, PATCH /api/employer/accommodations/:id |
| Notifications | GET /api/notifications, PATCH /api/notifications/:id/read, POST /api/notifications/read-all |
| Seeker assistance | GET /api/seeker/assistance/ngos, GET and POST /api/seeker/assistance, PATCH /api/seeker/assistance/:id |
| NGO assistance | GET /api/ngo/assistance, GET /api/ngo/assistance/:id/profile, POST /api/ngo/assistance/:id/suggestions |
| Reports | POST /api/applications/:id/report, GET /api/admin/recruitment-reports, PATCH /api/admin/recruitment-reports/:id |

Application submission uses the returned profile version and explicit confirmation. Accommodation sharing, NGO consent changes and offer responses also require body confirmation. A conflict such as duplicate submission, invalid transition, exhaustion of available vacancies or a stale preview returns HTTP 409.

## Stage 8 recommendations and analytics

These authenticated GET endpoints use the session account and return no-store responses.

| Endpoint | Role | Response |
| --- | --- | --- |
| /api/seeker/recommendations?limit=12&offset=0 | Seeker | Ranked items and total. Limit 1–24 and offset 0–10000. |
| /api/seeker/recommendations/:jobId/explanation | Seeker | Score and factor breakdown for an eligible listing. |
| /api/seeker/analytics | Seeker | Own application and saved job counts, recommendation inventory. |
| /api/employer/analytics?job=123 | Employer | Own job and recruitment totals. Job filter is optional. |
| /api/ngo/analytics | NGO | Aggregates scoped to currently active consent. |
| /api/admin/analytics | Administrator | Platform aggregates with demo separation and small-group suppression. |

Missing sessions receive 401, wrong roles receive 403, invalid IDs or paging receive 400, and a job outside the eligible or owned scope receives 404. The profile update accepts optional experience_years, preferred_work_mode and matching_facilities.

## Stage 9 WhatsApp assistance

GET /api/whatsapp/preview starts a simulation. POST /api/whatsapp/preview accepts a bounded text message and the previous preview cursor, and returns localized lines and eligible public links. It cannot send external messages. GET /api/webhooks/whatsapp verifies a Meta challenge. POST verifies raw bytes against the signature and processes supported inbound events. Disabled webhook routes return 404, incomplete configuration returns 503, bad verification tokens return 403 and invalid signatures return 401.

## Stage 10.1 résumé builder

The authenticated seeker API supports GET and POST /api/seeker/resumes and GET, PATCH and DELETE /api/seeker/resumes/:id. PATCH requires the current version, and DELETE requires confirm=true. Lists omit draft content. Another seeker receives 404 for a private draft.

## WhatsApp application notifications

The seeker-only routes are GET /api/seeker/whatsapp for settings and recent delivery status, POST /api/seeker/whatsapp/link for a one-time verification link, PUT /api/seeker/whatsapp for confirmed consent and preferences, and DELETE /api/seeker/whatsapp for confirmed unlinking. The signed WhatsApp webhook consumes verification messages and delivery receipts. Settings responses omit full phone numbers and provider message identifiers.
