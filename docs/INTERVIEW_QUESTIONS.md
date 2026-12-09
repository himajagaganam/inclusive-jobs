# Stage 1 interview questions

**Why separate the frontend and backend?** The frontend renders the interface. The backend handles HTTP requests and will enforce data and access rules.

**Why separate app configuration from startup?** The test can import the Express app and listen on an available port without starting the regular development server.

**What does Vite's development proxy do?** It forwards same-origin requests under `/api` from the dev server to Express on port 5000.

**Why return HTTP 404 for an unknown route?** It gives clients a standard status that identifies a missing resource. The JSON body provides a readable message.

**How will you protect future SQL queries?** Use placeholders and pass user-supplied values as separate parameters through pg.

**What does the health endpoint verify?** A 200 response confirms the API process can answer HTTP requests.

## Stage 2

**Why use a pool?** A pool reuses connections and sets a limit on how many the server opens.

**What prevents two applications for one job?** The unique constraint on `(seeker_id, job_id)` enforces the rule in PostgreSQL, including when requests arrive concurrently.

**Why use a join table for skills?** A skill can belong to several jobs, and a job can require several skills. Each join row records one pair.

**Why use a transaction for demo seeding?** Related inserts, including accounts, applications and notifications, succeed or roll back together.

**What does the database health route check?** It runs `SELECT 1` to verify that PostgreSQL can answer a query. The process health route answers independently.

**What does using a SQL parameter change?** PostgreSQL receives the value separately from the SQL statement, so the input is treated as data.

## Stage 3

**How does authorization differ from authentication?** A valid session identifies the caller. Role and organization middleware decide whether the caller can use a particular route.

**Why read the database after verifying a JWT?** A signed token proves the issuer created it. The database shows whether the account is still active and what it can currently access.

**Why use an HTTP-only cookie?** Browser code cannot read the session token directly. The browser still attaches the cookie, so state-changing requests require a trusted Origin to prevent CSRF.

**What makes bcrypt different from encryption?** It produces a salted, intentionally expensive hash and supports verification without recovering a plaintext password.

**Why make registration transactional?** If creating the profile fails, PostgreSQL rolls back the corresponding user insert. The unique email constraint also protects against concurrent duplicate signup.

**What does logout do to a JWT?** It clears the browser cookie. A copied token may still work through its expiry while the account remains active.

## Stage 4

**Why keep filters in the URL?** A search can be bookmarked, refreshed or sent to someone else. The page reconstructs its controls from the query string.

**Why filter jobs in the browser for this stage?** The current dataset is small, and a single request returns all of the fields needed for filters. A larger dataset would need indexed server-side searches and pagination.

**How do you avoid stale job details when the route changes?** The effect aborts the previous request. The page only uses data for the current job ID.

**Why show a text status for accessibility features?** It conveys the recorded status without relying on color or interpreting unknown as unavailable.

**How are frontend and backend role checks different?** React controls dashboard navigation. Express checks the active account and authorizes protected requests independently.

## Stage 4.1

**Why keep the employer role when adding households and individuals?** Authorization describes what an account can do. Provider type describes who is offering the job. Keeping them separate avoids duplicating permission rules.

**Why compute availability at read time?** A deadline can pass without a database write. PostgreSQL compares it with the current time and also checks known vacancy counts.

**How does the product handle an unavailable translation?** It labels the language fallback and preserves the source listing. This avoids misrepresenting employer content.

**Can voice search submit a form?** The demo only fills an editable search field after a deliberate start action. The person reviews the transcript and triggers search separately.

**What belongs in browser accessibility storage?** Theme, typography, language and interaction preferences. Disability diagnoses, contact details and audio are outside that storage.

## Stage 6

**Why save an application snapshot?** It preserves the exact information the candidate confirmed sharing even if the candidate edits the main profile later.

**How is accepting the last vacancy safe?** Each acceptance locks the application and job records, checks eligibility, changes the remaining vacancy count, and records the accepted offer in one transaction.

**How does consent revocation work?** Every new NGO profile access or suggestion checks the current consent and verified owner. Revocation blocks later requests without deleting the audit history.

**Why use structured notification types?** The database stores what happened and the relevant reference. The UI renders a translated message in the reader's chosen language.

## Stage 7 accessibility and localization

How do you distinguish interface language from speech support? The locale registry defines interface languages. The browser separately reports recognition, synthesis and installed voices. How does the assistant protect sensitive actions? A fixed intent list opens approved routes and authorized reads. Existing forms require confirmation before writes.

## Stage 8 recommendations and analytics

Why normalize weights? Optional or unknown data provides no evidence. Dividing by the weights of comparable factors keeps results on the same 0–100 scale. How are analytics scoped? Session identity restricts the queried rows before aggregation. NGO reporting also checks active consent and scope.
