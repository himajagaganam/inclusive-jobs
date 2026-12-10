# Architecture

```mermaid
flowchart LR
    Browser -->|development /api proxy| Vite
    Vite --> Express
    Express --> Routes
    Routes --> Controllers
    Controllers --> Services
    Services --> Pool
    Pool -->|TLS with certificate verification| PostgreSQL
```

React displays the temporary landing page. Express routes dispatch requests, controllers validate IDs and format HTTP responses, and job services contain SQL. Error middleware returns generic JSON for unexpected failures. The process health route works independently of PostgreSQL. The database health route checks `SELECT 1` and returns HTTP 503 on a connection failure.

The pg pool opens database connections on demand and reuses them across requests. It has a connection limit and timeouts. Request queries borrow a connection automatically. Migration and seed commands keep one client for a transaction so all related changes commit together or roll back. The backend closes its pool during shutdown.

Stage 2 adds public job reads and database tooling. Private recruitment workflows, complete dashboards and deployment belong to later stages.

## Stage 3 authentication

React authentication context handles session restoration, registration, login and logout. Role-specific route guards control navigation. Express separately enforces authentication and authorization before protected API handlers. The authentication service uses parameterized SQL and a transaction for registration. Shared middleware checks the trusted origin, validates cookies, reloads account status from PostgreSQL and checks the required role.

## Stage 4 public experience

React Router places the homepage, discovery, details, informational pages and secured dashboard routes inside a shared site layout. The jobs service calls the existing public endpoints. The list and detail SQL now share a published-jobs projection that includes required skills and workplace feature statuses. Search and filtering run in the browser over the current small dataset. The API uses the same published-only boundary, and cookie authentication still runs through Express.

## Stage 4.1 marketplace and access services

The server keeps provider ownership and existing roles while broadening the organization record with provider types and private contact fields. Public job reads expose a fixed projection and calculate availability using PostgreSQL time. Discovery applies education, category, experience and vacancy filters to the current dataset without publishing write routes.

The React layout mounts accessibility and language controls for every route. The preference provider validates settings before storing them and applies CSS tokens to the document root. i18next handles interface strings. Dynamic job translation and optional speech are separate adapters so public discovery works with plain text and a standard browser.

## Stage 5 dashboard workflow

The dashboard router authenticates the cookie, checks roles and trusted origins, and routes requests to owner-scoped services. The provider dashboard fetches its own jobs and counts their statuses. Administrator review and provider actions use transactional lifecycle rules. The seeker dashboard calls the same public jobs service and uses separate private endpoints for saved jobs and profile edits. React refetches dashboard data after successful actions.

## Stage 6

Recruitment routes authorize users before delegating to services. Applicant- and owner-scoped SQL protects application, interview, and accommodation reads. Mutations use transactions to keep lifecycle state, history, notifications, audits and vacancies consistent. The NGO assistance service checks the current verified organization and consent before any limited access or job suggestion.

## Stage 7 accessibility and localization

The shared layout mounts the assistant on public and authenticated routes. The locale registry controls interface options and persisted language. The assistant parses bounded text into fixed intents and delegates searches and reads to existing routes and APIs. Speech adapters are optional browser capabilities. Backend authorization continues to control recruitment and accommodation access.

## Stage 8 recommendations and analytics

matching.js calculates deterministic scores. recommendations.js supplies eligible published jobs from jobs.js and uses the signed-in profile. analytics.js aggregates PostgreSQL rows behind role-scoped routes. The candidate dashboard and assistant share factor labels for the three supported locales.

## Stage 9 WhatsApp assistance

The website assistant and messaging preview reuse shared intent recognition. The conversation service emits text and fixed-route links using the eligible-job queries. The Cloud route verifies original bytes before JSON parsing, processes state under a transaction, and delegates outbound delivery to a separate transport interface.

## Stage 10.1 résumé builder

The lazy-loaded seeker résumé route uses the existing authenticated dashboard API and deferred locale dictionaries. The shared document preview provides the semantic content used by browser printing. Draft persistence is independent from recruitment.

## Stage 11 deployment preparation

The private résumé module uses migration 008 and a lazy-loaded seeker page. The same semantic document renders in the preview and browser print. Migration 009 adds encrypted WhatsApp preferences and a committed delivery outbox. Recruitment writes the outbox with its in-app event, then a separate worker processes delivery. Production keeps the Cloud worker off while résumé creation, ordinary recruitment and the preview remain available.
