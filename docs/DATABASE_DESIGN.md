# Database design

Stage 2 defines 16 application tables in the `inclusive_jobs` schema. The migration runner adds `schema_migrations` to record the baseline version, checksum and application time.

```mermaid
erDiagram
    USERS ||--o| SEEKER_PROFILES : has
    USERS ||--o| ORGANIZATIONS : owns
    SEEKER_PROFILES ||--o{ SEEKER_SKILLS : lists
    SKILLS ||--o{ SEEKER_SKILLS : describes
    ORGANIZATIONS ||--o{ JOBS : publishes
    JOBS ||--o{ JOB_SKILLS : requires
    SKILLS ||--o{ JOB_SKILLS : describes
    SEEKER_PROFILES ||--o{ SEEKER_ACCESSIBILITY_NEEDS : records
    ACCESSIBILITY_FEATURES ||--o{ SEEKER_ACCESSIBILITY_NEEDS : describes
    JOBS ||--o{ JOB_ACCESSIBILITY_FEATURES : reports
    ACCESSIBILITY_FEATURES ||--o{ JOB_ACCESSIBILITY_FEATURES : describes
    SEEKER_PROFILES ||--o{ APPLICATIONS : submits
    JOBS ||--o{ APPLICATIONS : receives
    APPLICATIONS ||--o{ APPLICATION_STATUS_HISTORY : tracks
    APPLICATIONS ||--o{ ACCOMMODATION_REQUESTS : includes
    SEEKER_PROFILES ||--o{ SAVED_JOBS : bookmarks
    JOBS ||--o{ SAVED_JOBS : appears_in
    USERS ||--o{ NOTIFICATIONS : receives
    USERS o|--o{ AUDIT_LOGS : acts
    USERS o|--o{ APPLICATION_STATUS_HISTORY : changes
```

| Table | Purpose |
|---|---|
| `users` | Stores unique lowercase emails, password hashes, account status, and seeker, employer, NGO or admin role. |
| `seeker_profiles` | Stores the display profile linked to a seeker account. |
| `organizations` | Stores an employer or NGO profile and verification status. |
| `skills` | Catalogs skill names. |
| `seeker_skills` | Connects seekers and skills. |
| `jobs` | Stores postings, work arrangements, experience, optional salary and publication status. |
| `job_skills` | Connects postings and required skills. |
| `accessibility_features` | Catalogs accessibility categories. |
| `seeker_accessibility_needs` | Stores optional, private candidate preferences. |
| `job_accessibility_features` | Reports confirmed, unavailable or unknown workplace features. |
| `applications` | Stores a seeker's application and current status for a job. |
| `application_status_history` | Records status events with an optional actor and timestamp. |
| `accommodation_requests` | Stores an application-specific adjustment and its progress. |
| `saved_jobs` | Connects seekers and bookmarked jobs. |
| `notifications` | Stores user messages and an optional read time. |
| `audit_logs` | Records bounded action names, entity references and timestamps. |
| `schema_migrations` | Tracks the committed schema baseline and its checksum. |

A primary key identifies a row. A foreign key requires a referenced row to exist. Composite foreign keys also ensure only seekers can have seeker profiles and only employer or NGO accounts can own organizations. Join-table primary keys use both foreign keys to prevent repeated pairs. Applications use a generated ID for references and a unique seeker/job pair to prevent duplicate applications, even with concurrent requests.

Identity integers keep references easy to read. `timestamptz` records a moment in time. Future write queries will set `updated_at` when editing a record. Check constraints limit statuses and enforce a complete, ordered salary range when one is supplied. Indexes support publication ordering, organization/job relationships, application history and notifications.

Candidate preferences and accommodation requests stay outside public queries. Future private APIs must verify ownership and grant access only to authorized recipients. Disability-related information must never be used to automatically reject candidates. The audit table accepts structured event fields and has no free-form payload for secrets or medical details.

## SQL practice

```sql
SELECT j.title, o.name
FROM inclusive_jobs.jobs AS j
JOIN inclusive_jobs.organizations AS o ON o.id = j.organization_id
WHERE j.publication_status = 'published'
ORDER BY j.published_at DESC;

SELECT status, count(*)
FROM inclusive_jobs.applications
GROUP BY status;
```

Use `WHERE j.id = $1` with `pg.query(sql, [jobId])` in application code. PostgreSQL receives the ID as a value separate from the query text.

## Stage 4.1 marketplace fields

Migration 003 adds provider type and optional private contact email to the existing organizations table, preserving roles and ownership. Public jobs explicitly select the provider display name and type. Private contact email and account identity are outside that projection. The MVP uses an existing organization row even for an individual or household.

Jobs now store broad category codes, optional custom category, education level, qualifications, responsibilities, vacancies, deadline, pay frequency, training, schedule, source language and a demo flag. Paused, closed and draft listings stay outside public reads, as do listings with non-visible moderation states. Visible published vacancies are expired at the stored deadline, filled when the supplied vacancy count is zero, and otherwise open. Missing vacancy counts and legacy qualification details are left unspecified.

The opt-in marketplace seed adds 36 explicitly fictional jobs and 10 fictional providers. It uses stable slugs and conflict-safe inserts. The old demo listings receive metadata while their IDs, descriptions, accounts and applications remain intact.

## Stage 5 marketplace persistence

Migration 004 adds provider city, optional accommodation availability, a private seeker profile details object, rejected moderation status, and audit event codes. Existing job, user, provider, skill, facility and notification tables are reused. Migration 005 stores a public title snapshot for saved jobs. Existing migration files and listing identifiers are preserved.

Job saves lock the provider and owned job, update the selected job and replace its skill and facility links in a single transaction. Publishing and review lock relevant rows until their state and audit writes are committed. The private seeker profile uses validated lists and optional fields. Neither the public jobs projection nor provider dashboards read that data.

## Stage 6 recruitment

Migration 006 retains the application, history, accommodation, notification, and audit tables. It adds sanitized profile snapshots, introduction and offer text, response and withdrawal timestamps, structured notification payloads, and a sharing timestamp for accommodations. It adds four tables for interviews, NGO consents, suggestions, and recruitment reports.

Applicants and jobs continue to have a unique pair on applications. Consent is unique per seeker and NGO, a suggestion is unique per consent and job, and an interview is keyed by application. PostgreSQL row locks serialize competing acceptance of an available position. Ordinary status changes never decrement vacancies.

## Stage 8 recommendations and analytics

Stage 8 uses the existing PostgreSQL schema and indexes. Optional structured matching preferences are kept in seeker_profiles.private_details. Ranking reads public job and skill records. Analytics aggregate existing job, application, interview, consent, suggestion and audit records. No score or per-candidate analytics snapshot is persisted.

## Stage 9 WhatsApp assistance

Migration 007 adds whatsapp_sessions and whatsapp_deliveries, both with indexed expiry timestamps. Keys are keyed hashes. The preview does not write to these tables. Existing recruitment records and candidate identity remain separate from messaging.

## Stage 10.1 résumé builder

Migration 008 adds resume_drafts with seeker ownership, bounded JSON content, template and language fields, a version, and timestamps. The owner and recency index supports the saved list.

Migration 009 adds whatsapp_preferences and whatsapp_outbox. The preferences table stores encrypted numbers, keyed lookup values, expiring verification challenges and consent. The outbox references the unique source in-app notification and the intended candidate and application. A separate worker claims committed rows.
