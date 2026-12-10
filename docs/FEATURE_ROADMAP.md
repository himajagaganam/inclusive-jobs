# Feature roadmap

| Module | Stage 4.1 status | Next work |
|---|---|---|
| Marketplace and jobs | Published catalog, 14 categories, education and experience filters, vacancies and deadline status. | Owner-scoped creation, validation, preview and publishing. |
| Job providers | Registration accepts 11 provider types, a display name and optional private email. Existing employer/NGO roles and verification remain. | Provider self-service editing, verification staff controls and lifecycle actions. |
| Publishing and moderation | Draft, published, paused and closed states. Only visible published jobs appear in public APIs. | Add authenticated reporting with reason categories, duplicate throttling, case status, moderator-only review, audit trails and appeal handling. Keep reporter and household details private. |
| Candidate profiles | Account registration, profile record and skills/accessibility schema. | Candidate-entered experience, flexible schedules, preferences, optional accessibility disclosure and consent history. |
| Applications and accommodations | Private relational foundations. Public details explain that online applications are not enabled. | Candidate and provider workflows, secure accommodation sharing, explicit NGO delegation and status updates. |
| Accessibility and language | Global settings, English/Telugu/Hindi resources and a small browser speech demonstration. | Assistive-technology walkthroughs, native-language review, additional locales, domain speech and confirmation flows. |
| Recommendations, WhatsApp and analytics | Product and privacy requirements documented. | Explainable skill- and preference-based recommendations, opt-in recruitment channels and privacy-aware reporting. |

For publishing operations, require authentication, provider ownership and verification where applicable on the server. Use parameterized queries and record meaningful changes in the audit log. Report submissions and moderator decisions should be separated so reports cannot directly unpublish another provider's job. Candidate consent should specify which NGO, data, action and duration it permits. Disability information must never be used for automated rejection.

## Stage 5 update

Provider-owned job creation, preview, edits and lifecycle actions are implemented. Provider verification and job approval are separate administrator actions. The seeker dashboard now has private profile editing and persistent saved jobs. Administrators can review providers and jobs, suspend or restore non-admin accounts and view audit activity. Applications, candidate tracking, job reports and consent-based NGO referrals remain planned.

## Stage 6 update

Applications, interviews, accommodations, accepted-offer vacancy accounting, notification read state, and consent-based NGO suggestions are implemented. Applications assisted by an NGO still require the candidate to review and submit. External calendars, secure attachments, recommendations, external messaging and conversational voice remain future work.

## Stage 11 deployment preparation

Available locally before public deployment: private résumés with three print templates and English, Telugu and Hindi document headings, plus verified-number WhatsApp preferences and mock-tested recruitment notifications. Public deployment and production cross-account tests are Stage 11. Live WhatsApp configuration and approved templates are Stage 11.1. Application-specific résumé sharing remains deferred.
