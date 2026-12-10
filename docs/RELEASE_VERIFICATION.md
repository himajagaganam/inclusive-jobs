# Stage 10 release verification

## Functional and privacy coverage

- Separate Edge sessions registered an individual provider and seeker, verified the provider, approved a nontechnical listing with two vacancies, found it via discovery and recommendations, saved it and submitted without attachments. The provider shortlisted the candidate, scheduled and rescheduled an interview, responded to an accommodation request and issued an offer. Acceptance reduced available vacancies from two to one. Notifications and provider analytics reflected the decision. Closure prevented another seeker from applying. The isolated schema was removed.
- The cross-account run also checked NGO assistance, limited profile sharing, job suggestions, revocation, unrelated account denial, and account suspension and restoration. Existing database suites covered marketplace edits, pause and reopen, application withdrawal, concurrent offer decisions, recruitment reports, authorization, authentication and private recommendation explanations.
- Job locations for individual and household providers now expose a recognized city or a generic unavailable location. This applies to public discovery, recommendations, messaging and recruitment responses. Existing stored job data is preserved. Employers and moderators should keep addresses and contacts out of other public free-text fields.
- The privacy page now describes recruitment, shared accommodations, revocable NGO consent, optional browser speech and the WhatsApp preview. No legal compliance certification was evaluated.

## Security review

- Authentication uses bcrypt, expiring HS256 tokens with expected issuer and audience, and a server-side status check on protected requests. Production cookies are Secure, HTTP-only, SameSite Lax and use the host prefix. Mutation routes verify trusted origins and JSON. Existing login, recruitment and webhook limits were exercised. Public job reads now have their own rate limit.
- Spot checks of resource identifiers returned 404 for unrelated accounts, and suspended sessions returned 401 until the account was restored. Candidate accommodation text was excluded from unrelated accounts. A PostgreSQL fixture verified that residential street text did not reach the public job response.
- Reviewed SQL parameterization, public response projections, React text rendering, request size limits, Helmet headers, webhook raw-body signatures and deduplication, and credential exclusion. TLS certificate validation is required in the PostgreSQL pool. npm audit reported zero vulnerabilities for the complete dependency tree and for production dependencies. This review used targeted automated regressions. Independent penetration testing remains outstanding.
- WhatsApp was tested via the preview and mock Cloud transport. No Meta credentials or support number are configured locally. A Cloud transport error retains the delivery claim to avoid a possible duplicate and can require a new inbound message.

## Optimization and database

- Vite now separates English, Telugu and Hindi dictionaries and loads the active language before rendering, with subsequent languages fetched on selection. Dashboard views are loaded on demand. The seeker profile and saved-job views no longer request the public listings. Existing language preferences survive reload.
- Before optimization, the production entry was 545.40 kB minified and 158.23 kB gzip. After optimization, the entry was 377.69 kB minified and 121.20 kB gzip. The selected language is a separate request. English was 57.52 kB minified and 12.74 kB gzip. These are artifact measurements.
- The development Neon database tracked 007 after migration and rerunning it reported no pending changes. Job count stayed at 48. The database suite checks repeatable seeding in a disposable schema. Read-only EXPLAIN checks showed normal sequential scans over small development job, application and analytics datasets. A WhatsApp expiry lookup used its expiry index. Existing indexes cover published job order, applications by seeker and job, notifications by user, and WhatsApp expiry. The observed plans did not justify a new index.

## Accessibility and release checks

- The keyboard-only flow started at the homepage skip link, entered and exited the accessibility dialog, ran a typed search, opened a listing and confirmed and submitted an application.
- Actual Edge tab zoom was set to 200%. Device pixel ratio changed from 1 to 2 and the layout width changed from 1440 to 720 CSS pixels. Job discovery showed zero horizontal overflow at that zoom. This was a separate check from the in-app text size preference.
- Eleven targeted axe scans returned zero violations across representative public, recommendation, application, recruitment, analytics and preview states. Seven public routes reflowed without horizontal overflow at 320, 390, 768, 1024 and 1440 pixels with 200% in-app text and high contrast. The sort control, help page and footer were adjusted after detecting overflow. Automated checks do not certify WCAG compliance. Native-speaker review, a real screen reader, physical microphone recognition and audible playback remain pending.

Simulated Edge checks verified transcript editing, microphone permission denial, missing voices, typed fallback and a resulting PostgreSQL search. For manual speech checks, use a device with a microphone and installed voices. In each language, grant permission, speak an example search, edit its transcript before running it, and listen to a response with the correct voice. Repeat with permission denied and with the matching voice removed. Verify that typed commands and visible text remain usable.

See [deployment instructions](DEPLOYMENT.md) for the Render setup and post-deployment smoke checks.

## Stage 11 preparation

Stage 11 local checks opened both modules as the same isolated seeker in Edge, exported and inspected a selectable Hindi A4 résumé, and confirmed that the selected WhatsApp language and categories persisted. The production build passed. Development migration tracking showed 001 through 009. Live Render and production workflows await account setup and approval.
