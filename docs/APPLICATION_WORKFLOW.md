# Application workflow

A seeker can apply for a real listing that is approved, published, open, and owned by an active verified provider. The application page previews the name, city, and relevant work and education fields associated with the candidate profile. It also accepts an optional introduction. The seeker confirms the preview before submitting. A hash of that preview prevents the system from sharing a newer profile version without review.

Contact details, disability-related information, and private accessibility preferences stay outside the snapshot. A résumé, certificate, degree, and prior experience are never required by the submission service. The provider evaluates the candidate-shared information. Secure file storage and résumé attachments remain future work.

## Status transitions

| Actor | From | Allowed actions |
|---|---|---|
| Seeker | Eligible job | Submit once after confirmation |
| Job provider | Submitted | Move under review or reject |
| Job provider | Under review | Shortlist or reject |
| Job provider | Shortlisted | Schedule an interview, select, or reject |
| Job provider | Interview scheduled | Reschedule, cancel back to shortlisted, select, or reject |
| Job provider | Selected | Send an offer with text terms, or reject |
| Seeker | Offer received | Confirm acceptance or decline |
| Seeker | Active application | Confirm withdrawal, preserving history |

A terminal application cannot transition again through these endpoints. Job closure preserves records and prevents new applications. Existing holders can decline outstanding offers. Acceptance requires a still-eligible opening.

## Vacancies

The job's vacancies value represents remaining positions. Submission, review, shortlisting, scheduling, selection and offer creation leave it unchanged. Offer acceptance locks the application and job, then atomically decrements the open vacancy count and records the status plus history, audit event, and notification. A competing request cannot claim the same final opening. The remaining count is zero when filled. Editing adds or removes remaining openings through the provider's review process. The editor sends a save version so a stale form cannot silently restore a recently filled slot.
