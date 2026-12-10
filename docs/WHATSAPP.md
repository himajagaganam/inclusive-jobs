# WhatsApp employment assistance

## Use the preview

Open **WhatsApp preview** in the site footer or visit `/whatsapp`. Choose English, Telugu or Hindi using the numbered menu. The preview searches the live PostgreSQL job catalogue. Its messages never reach WhatsApp. You can use the preview without a Meta account or any messaging credentials.

Use **Find jobs**, a command such as `Find housekeeping jobs`, `సంగీత ఉద్యోగాలు చూపించండి`, or `हैदराबाद में नौकरियाँ खोजें`, or a combination such as `category=crafts; location=Pune; type=part_time; experience=0`. Filter keys are `title`, `skills`, `category`, `location`, `type`, `mode`, `training`, `education`, `experience` and `feature`. Type `next` for another page, a displayed result number for job details, `0` for the main menu, or `reset` to restart.

Job details distinguish confirmed, unavailable and unknown facilities. Employer titles and provider names stay in their original language. Exact residential locations for household and individual providers are excluded from messages. The website handles login, application review and submission. **Check application status** opens signed-in My Applications and never displays personal status in a chat. **Get employment assistance** leads to NGO information and the website's existing consent workflow.

If the site operator supplies a legitimate support number, a click-to-chat link opens WhatsApp with a localized message the user can edit and send. It is independent of Cloud API configuration.

## Enable the optional Cloud API

1. Set up the official WhatsApp Business Platform with an authorized business phone number and test recipient. Use a Graph API version supported by your Meta app. [Meta WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/)
2. Configure `WHATSAPP_ENABLED=true`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_API_VERSION`, and `PUBLIC_APP_URL` in the deployment environment. The latter must be the site's actual HTTPS origin. An optional `WHATSAPP_SUPPORT_NUMBER` is used only for click-to-chat. See [the environment template](../backend/.env.example).
3. Apply migration 007 to the approved target database before enabling the adapter. Set up the HTTPS callback at `/api/webhooks/whatsapp`, enter the verification token and subscribe to the WhatsApp `messages` field. Keep query strings, message payloads and authorization headers out of access logs. [Meta webhook setup](https://developers.facebook.com/docs/graph-api/webhooks/getting-started)
4. Send a single message from an approved recipient to the business number and confirm a response. This is a manual live verification step. Automated tests use mock transport and do not contact Meta.

Webhook POSTs validate the HMAC of the raw bytes, restrict events to the configured business number and accept incoming messages within the reply window. The public conversation and preview handle job discovery. The optional recruitment notification feature adds verified number linking, consent, approved templates and STOP. Application submission and private status details stay on the website. [WhatsApp notification setup](WHATSAPP_NOTIFICATIONS.md)

Cloud sessions store an HMAC of the sender identifier, the selected language, menu step and recent public job IDs. Search filters are stored only to continue a paginated search. Sessions expire after 30 minutes and delivery hashes after two days. Valid webhook traffic removes expired rows. To enforce deletion even during idle periods, schedule deletes against the two `expires_at` columns in the deployment database. The web preview keeps conversation state and recent turns in page memory and clears them on reset or reload.

The processor commits each delivery claim before sending and suppresses repeated replies. A transport failure returns HTTP 502. A repeated delivery is acknowledged without sending again, so a failed or timed-out reply can require the sender to try a new message. The stage does not promise delivery across transport outages.

## Verification

Edge verified the three conversation languages, real PostgreSQL job details, secure application handoff, and loading and error recovery. Two targeted axe scans found no violations. The high-contrast preview reflowed at 320 CSS pixels with 200% application text and reduced motion. [Mobile preview screenshot](screenshots/stage-9/whatsapp-preview-mobile.png)
