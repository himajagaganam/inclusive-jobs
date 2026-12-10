# Résumé builder

Open **Résumé builder** from the seeker dashboard. Choose a blank draft or review profile data before importing selected sections. Importing from an existing draft asks for confirmation before replacing any selected information. Private accessibility notes, medical information, accommodation requests and private contact details are excluded from import. The personal information review includes the account email. Enter your city and region manually so the builder does not import free-form location text that might contain a home address.

Use the seven steps to add personal information, a summary, skills, work experience, education and training, additional information, and a template. Formal education and paid experience are optional. The rule-based suggestions use the role, skills and tasks you enter. Dictation is optional where the browser supports it, and you can edit the text before saving.

The saved list supports editing, preview, duplication and confirmed deletion. Drafts are accessible only to the owning seeker. The builder stores drafts in PostgreSQL, with no résumé content in browser localStorage. Deleting a draft cannot retrieve a PDF you already exported or sent yourself. Application-specific résumé sharing is deferred. Existing applications remain independent of the builder.

Choose Classic ATS-friendly, Modern Professional or Skills First. Each template omits empty sections. Choose English, Telugu or Hindi for the printed headings independently of the website language. Your writing remains in the language you entered.

On the preview step, choose **Print / Save as PDF**. In the browser print dialog, choose **Save as PDF** and turn off browser headers and footers. The printed document uses A4 with selectable text. ATS compatibility and every device font combination have not been verified.

The assistant accepts **Open resume builder**, **Open saved resumes**, **Next resume step**, and **Previous resume step**, with Telugu and Hindi equivalents available in its command examples.

## Verification commands

Run `npm.cmd run test` for field validation and import privacy. Run `node --env-file=backend/.env --test backend/scripts/resumes.integration.js` for isolated PostgreSQL ownership and persistence checks.

## Browser and PDF verification

Edge verified keyboard-only creation, editable drafts, profile import, template switching, confirmed deletion and a 320 px preview with high contrast and 200% text. Two targeted axe scans found zero violations. Four synthetic PDFs were rendered and inspected. English, Telugu and Hindi text remained selectable, and the long English sample flowed onto a second A4 page without clipping. [Mobile preview](screenshots/stage-10.1/resume-mobile.png)
