# WhatsApp application notifications

Open **WhatsApp notifications** from the seeker dashboard or profile. Enter your number with a country code and confirm linking. Use **Open WhatsApp to verify** to send the prepared one-time message from that number. Return to InclusiveJobs and refresh the verification status. The token expires after ten minutes. Verification only proves control of the number. Choose categories and a language and explicitly agree before enabling updates.

Use the dashboard to disable delivery, replace your number or unlink it. Reply **STOP**, **ఆపు** or **बंद** to the same WhatsApp business number to disable delivery. Previously sent messages remain in the recipient's WhatsApp history. A send that has already begun can finish while an opt-out is being recorded.

Recruitment queues events through the in-app notification service. The event and its delivery record commit with the recruitment transaction. A separate worker sends after commit. Only the verified seeker with matching active consent, enabled category and active account is eligible. The worker rechecks these conditions before sending. A worker failure does not roll back recruitment.

Numbers are encrypted at rest with AES-256-GCM and matched to verified inbound senders with a keyed hash. Only the last four digits are displayed. Challenge tokens are stored as hashes. Each delivery stores its application, recipient account, event, consent revision, attempt count and provider status. The message omits candidate and employer names, offer terms and private interview or accommodation details. The accommodation category uses a neutral application-update label.

## Optional live configuration

Keep the stage 9 Cloud configuration and apply migration 009. Set these additional variables privately through the operator's environment.

- `WHATSAPP_NOTIFICATION_NUMBER` is the international number corresponding to `WHATSAPP_PHONE_NUMBER_ID`. The candidate sends the verification message to this number.
- `WHATSAPP_NOTIFICATION_TEMPLATE` is the approved template name, with matching English (`en`), Telugu (`te`) and Hindi (`hi`) versions.
- `WHATSAPP_NOTIFICATION_KEY` is a private 32-byte random hexadecimal key. Keep it stable across process restarts. To replace it, unlink or reset affected subscriptions and reverify their numbers using the new key.

Submit these utility template bodies with one text parameter and a URL button at index 0. In each approved template, set the URL to your actual HTTPS site origin followed by `/seeker/dashboard?view=application&id={{1}}`. The app supplies the application identifier as the URL suffix. Website sign-in and application ownership checks protect the destination. The same configured business phone must receive the signed webhook. [Official Meta template reference](https://developers.facebook.com/docs/graph-api/reference/whats-app-business-account/message_templates/)

| Language | Suggested body | Button |
| --- | --- | --- |
| English | InclusiveJobs application update: {{1}}. Sign in to view details. Reply STOP to opt out. | View application |
| Telugu | InclusiveJobs దరఖాస్తు సమాచారం: {{1}}. వివరాల కోసం లాగిన్ చేయండి. ఆపడానికి STOP పంపండి. | దరఖాస్తు చూడండి |
| Hindi | InclusiveJobs आवेदन अपडेट: {{1}}। विवरण के लिए लॉग इन करें। रोकने के लिए STOP भेजें। | आवेदन देखें |

Templates are drafts pending approval in Meta. Verify the approved languages, button URL and a single test delivery with an authorized recipient before enabling on a public service. The app only uses approved template sends for proactive notifications. Signed webhook receipts determine Delivered status. A Cloud API acknowledgment without a receipt shows Accepted by WhatsApp.

HTTP 429 responses are retried with backoff up to three total attempts. Ambiguous network failures are marked failed without resending. This avoids sending a second message when the first may have reached Meta. Verified later receipts can establish delivery. Pending messages older than a day are cancelled. The current MVP has no automated retention purge for terminal delivery records.

## Verification

Run `node --env-file=backend/.env --test backend/scripts/whatsapp-notifications.integration.js` for the isolated PostgreSQL and mock transport test. The standard backend suite checks phone handling, encryption, event mapping, and outbound template payloads. Live Meta delivery requires separate configuration and verification.


Edge verified the mock verification, consent, category, disable and unlink flow, and returning to the private application route after sign-in. The targeted settings axe scan reported zero violations. [Settings screenshot](screenshots/stage-10.2/whatsapp-notification-settings.png)
