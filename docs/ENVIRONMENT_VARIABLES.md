# Environment variables

Enter production secrets directly in Render's environment dashboard. Keep development values in the ignored `backend/.env`. Use a fresh production signing secret, separate from development.

| Setting | Production value |
| --- | --- |
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `>=24 <25` in the Blueprint |
| `PORT` | Provided by Render |
| `DATABASE_URL` | Connection string for the separate production Neon database |
| `JWT_SECRET` | Random private value of at least 32 bytes. The Blueprint can generate it. |
| `AUTH_TRUSTED_ORIGINS` | Exact Render HTTPS app origin, without a trailing slash |
| `PUBLIC_APP_URL` | Same verified HTTPS origin. Needed only for Cloud WhatsApp. |
| `JWT_TTL_SECONDS` | Optional. Defaults to 3600. |
| `TRUST_PROXY_HOPS` | `1` for the intended Render proxy topology |

The résumé builder needs only the standard app and database settings. Keep `WHATSAPP_ENABLED=false` until Stage 11.1. For later activation, the Cloud service uses `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET` and `WHATSAPP_API_VERSION`. `WHATSAPP_SUPPORT_NUMBER` separately controls optional click-to-chat. Automatic alerts also use `WHATSAPP_NOTIFICATION_NUMBER`, `WHATSAPP_NOTIFICATION_TEMPLATE` and `WHATSAPP_NOTIFICATION_KEY`. [WhatsApp setup](WHATSAPP_NOTIFICATIONS.md)

For local production maintenance, set `NODE_ENV=production` and supply `INCLUSIVE_JOBS_PROD_DATABASE` and `INCLUSIVE_JOBS_PROD_HOST` matching the independently approved Neon destination. These confirmations are for the local operator session. Keep them out of the web service. Use `INCLUSIVE_JOBS_DEV_DATABASE` for development maintenance instead.

The demo seed requires both `INCLUSIVE_JOBS_SEED_DEMO=true` and, on production, `INCLUSIVE_JOBS_SEED_PRODUCTION_DEMO=true`. Use a private random `DEMO_ACCOUNT_PASSWORD` of 12–72 UTF-8 bytes. Administrator provisioning requires explicit approval, `INCLUSIVE_JOBS_CREATE_ADMIN=true`, `ADMIN_DISPLAY_NAME`, `ADMIN_EMAIL` and a private `ADMIN_PASSWORD`. Follow the ordering and safeguards in the [deployment guide](DEPLOYMENT.md).
