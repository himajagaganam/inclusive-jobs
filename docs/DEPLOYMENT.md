# Single-service deployment

Render can build and run one Express web service from the repository root. It serves Vite's production files and the Express API on the same origin. Use the included Blueprint or set the repository-root build command to `npm ci --include=dev && npm run build`, the start command to `npm start`, and the HTTP health check to `/api/health`. Express binds to Render's `PORT` on `0.0.0.0`. [Render web services](https://render.com/docs/web-services) · [HTTP health checks](https://render.com/docs/health-checks)

Set `NODE_ENV=production`, Node 24, the deployment Neon connection in `DATABASE_URL`, a strong `JWT_SECRET`, and the exact HTTPS site origin in `AUTH_TRUSTED_ORIGINS`. The Blueprint uses one trusted proxy hop for a service reached through Render's proxy. Reassess the hop count for a different network topology. Render terminates public HTTPS at its load balancer. [Render TLS and routing](https://render.com/docs/web-services#connect-from-the-public-internet)

Apply migrations to the selected Neon target separately before deployment. The development migration CLI intentionally refuses production mode and unexpected schemas. Never run the demo seed on a live service. Keep Cloud messaging disabled unless authorized credentials and the public site origin are available. See [WhatsApp setup](WHATSAPP.md).

After deployment, check the JSON responses from `/api/health` and `/api/health/db`, load the homepage and refresh a deep link. Verify that a valid sign-in receives a Secure, HTTP-only cookie, wrong-origin writes fail, and a missing API endpoint returns JSON 404. The application serves the SPA shell for browser HTML navigation, keeps the shell revalidatable, and caches Vite's hashed assets. Verify the health and authentication checks against the deployed service before using real accounts.

Stage 10 tests the production build locally. Render deployment and live WhatsApp messaging require separate operational verification.
