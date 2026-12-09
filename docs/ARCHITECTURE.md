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
