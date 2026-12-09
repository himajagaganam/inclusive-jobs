# Analytics guide

- **Job seeker:** Counts the signed-in candidate's applications, current application statuses, upcoming interviews, saved jobs and open recommendation inventory.
- **Employer:** Counts owned jobs and applications, current statuses, upcoming interviews and vacancies across open listings. Filter by an owned job. The offer acceptance metric is accepted offers divided by applications currently offered, accepted or declined. A zero denominator displays as unavailable. A filled or expired listing can still have a published status.
- **NGO:** Counts active relationships, suggestions and assistance activity within currently active consent. Assisted applications and acceptances require the application to reference that consent and profile sharing to remain active. Revoked records disappear from the analytics view.
- **Administrator:** Counts marked demo listings separately. Application and job aggregates exclude demo listings, and user/provider counts exclude accounts linked to demo providers. There is no separate demo marker on seeker accounts, so unlinked seeded users cannot be reliably identified. Location and monthly publication groups below five rows are suppressed. Monthly counts represent the publication timestamps of currently eligible genuine listings in the last twelve UTC months.

The screens use SQL counts with labeled values and visual bars. Application statuses are current states, so a shortlist count can go down when an application progresses. No historical adoption or conversion estimate is inferred.
