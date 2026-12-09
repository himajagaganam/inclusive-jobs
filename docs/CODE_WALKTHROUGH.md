# Code walkthrough

1. `frontend/index.html` provides the mount element. `frontend/src/main.jsx` mounts React and wraps the app in BrowserRouter.
2. `frontend/src/App.jsx` maps the root URL to the landing page and gives unfamiliar frontend URLs a fallback.
3. `frontend/src/index.css` loads Tailwind. Its utility classes style the landing page.
4. During development, `frontend/vite.config.js` forwards requests beginning with `/api` to Express on port 5000. The browser uses the same origin as the frontend during this flow.
5. `backend/src/server.js` starts listening. `backend/src/app.js` configures JSON parsing, mounts the health router, and registers 404 and error middleware.
6. `backend/tests/health.test.js` starts the Express app on an available loopback port, makes a real HTTP request and checks the status, content type and JSON body.

The Vite proxy applies during development. Production routing will be configured in a deployment stage.

## Stage 2 database and jobs

1. `backend/src/config/db.js` reads the connection URL when a query first needs it. The pool reuses PostgreSQL connections, verifies TLS certificates and closes when the server shuts down.
2. `backend/src/routes/jobs.js` connects job URLs to controllers. The details controller checks the ID before calling the service.
3. `backend/src/services/jobs.js` joins published jobs with organizations. For a single job it passes the ID as a separate SQL value and adds skills and workplace accessibility information.
4. `backend/scripts/database.js` checks the target name and database contents, takes a transaction-level advisory lock, and applies `database/schema.sql` once. The same runner hashes local demo passwords and applies `database/seed.sql` in a transaction.
5. `backend/tests/database-unavailable.test.js` checks error responses without a database. `backend/scripts/database.integration.js` reads the development fixtures through Express and checks seed repeatability and duplicate rejection in a separate schema that rolls back after the test.

## Stage 3 authentication flow

1. The form submits through `frontend/src/services/auth.js`. React authentication context stores the safe user record in memory and restores it from `/api/auth/me` on page load.
2. The auth router applies the Origin check and rate limits. Controllers validate input and turn service results into HTTP responses.
3. The auth service hashes new passwords and inserts the user and corresponding profile in one transaction. Login checks the stored bcrypt hash and account status.
4. Auth middleware signs the browser session cookie on success and verifies it on protected requests. Role and organization checks run against the user reloaded from PostgreSQL.
5. The isolation test creates its own PostgreSQL schema inside a transaction and rolls it back after exercising the real routes and bcrypt checks.

## Stage 4 frontend

- `SiteLayout` wraps public pages and account routes in the same header, skip link, content landmark and footer.
- The homepage search writes the keyword and location to the jobs URL. `JobsPage` reads those values with React Router, filters the small published dataset in the browser, and renders the matching `JobCard` components.
- `useJobs` calls the API service and cancels stale requests when a page changes. The details page fetches one listing separately.
- `AuthRoute` uses the existing authentication context for session restoration and role redirects. `DashboardShell` displays the signed-in identity and links to existing pages.

## Stage 5

- `JobEditor` collects listing details and supports a local preview. Save and submit call the authenticated provider API.
- `dashboard-jobs.js` checks ownership and lifecycle state and writes job, skill, facility and audit data together.
- `dashboard.js` handles administrator decisions, seeker profiles, snapshots for saved jobs and account notifications.
- The public list and job details continue to use one PostgreSQL projection. Real jobs become visible only after approval and disappear when availability changes.

## Stage 6

The job details route opens a seeker-only application preview. The API assembles and versions the permitted profile fields, then stores the candidate-confirmed snapshot. The recruitment dashboard loads its own lists and details. The backend decides allowed transitions and uses a transaction for each decision. The NGO service grants limited access through a separate consent record.

## Stage 7 accessibility and localization

Start at AssistantLauncher.jsx for the shared dialog, then follow AssistantPanel.jsx to assistantCommands.js for intent matching and destination selection. useSpeech.js handles recognition and synthesis. GuidedSearch.jsx uses existing discovery filters. accessibilityPreferences.js validates saved settings and upgrades legacy combined spacing.

## Stage 8 recommendations and analytics

Follow the authenticated routes in backend/src/routes/dashboard.js to recommendations.js and analytics.js. The scoring module accepts a profile and job and returns a score plus factor states. Recommendations.jsx renders job cards and the breakdown, and Analytics.jsx renders labeled counts, status lists and bars.
