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
