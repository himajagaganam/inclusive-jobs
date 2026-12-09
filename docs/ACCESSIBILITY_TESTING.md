# Stage 7 accessibility verification

## Automated tests

| Command | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: |
| `npm run test` | 4 | 0 | 0 |
| `npm run test:frontend` | 7 | 0 | 0 |
| `npm run db:test` | 2 | 0 | 0 |
| `npm run auth:test` | 18 | 0 | 0 |
| `npm run marketplace:test` | 1 | 0 | 0 |
| `npm run recruitment:test` | 1 | 0 | 0 |
| Total | 33 | 0 | 0 |

Authentication initially encountered a Neon DNS lookup failure and passed on retry. The marketplace and recruitment suites used isolated PostgreSQL schemas. Database verification also included reads from the seeded development schema. The frontend production build succeeds and reports a Vite chunk-size warning.

## Edge and axe-core

The isolated PostgreSQL flow published a new listing, found it in Hindi, submitted a confirmed application, and showed its status to the seeker. The employer reviewed the application, responded to a written accommodation request and scheduled an interview. A separate NGO account received limited access after the seeker granted consent. Notifications loaded. English, Telugu and Hindi assistant routes were exercised across four accounts. Telugu persisted after reload on all four dashboards.

Axe reported zero violations in the checked states for homepage, discovery, job details, login, registration, all four dashboards, the application form, applicant status in the assistant, job creation, recruitment list and detail, NGO consent and shared profile, notifications, and accessibility settings. The sample included default, dark and high-contrast views. These checks cover selected states and themes.

At a 320 CSS-pixel viewport, the job details page reflowed without horizontal scrolling with 200% application text, wide spacing and high contrast persisted across navigation. The application confirmation responded to the keyboard. Escape closed the assistant and returned focus. The typed assistant found a real job both with speech APIs removed and after simulated microphone permission denial.

Screenshots show [mobile job details with 200% text and high contrast](screenshots/stage-7/large-text-high-contrast.png) and [the employer recruitment view](screenshots/stage-7/provider-recruitment.png). Browser screenshots use generated fixture accounts and listings.

The keyboard check also verified the homepage skip link, tab focus staying inside the toolbar dialog, and focus restoration. Simulated recognition supplied an editable English transcript. Running the edited command returned real PostgreSQL results, and a simulated matching voice received the original description for playback. Guided search reached its review step and returned database-backed results after the optional questions were skipped.

## Manual follow-up

- With a real screen reader, traverse the skip link, header, dashboard navigation and form errors. Verify live announcements and modal focus order and return.
- Use browser zoom at 200% on desktop, then check narrow layouts at 320 CSS pixels. Check forms, dashboard navigation, tables, results and dialogs with combined typography preferences.
- Test microphone permission denial, speech recognition and audible playback on physical devices for all three locales. Remove the matching voice and verify written responses and typed commands remain available.
- Review interface wording with Telugu and Hindi speakers. The automated dictionary checks cover structure and interpolation. They cannot assess translation quality.

Axe scans detect a subset of accessibility issues. The project makes no claim of WCAG certification.
