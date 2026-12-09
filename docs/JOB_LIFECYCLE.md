# Stage 5 job lifecycle

The employer and NGO roles can manage jobs belonging to the provider profile they own. Providers can create private drafts immediately after registration. Publishing requires both an approved provider profile and a separate listing review by an administrator.

| Current condition | Action | Result |
|---|---|---|
| New listing | Save as draft | Private draft with a stable ID, skills and accessibility facilities saved in one transaction. |
| Draft or rejected | Submit for review | Pending review. The server requires a verified provider, at least one vacancy and a future deadline. |
| Pending review | Administrator approval | Published and publicly searchable. The server checks the provider is active and verified and that the opening is still valid. |
| Pending review | Administrator rejection | Rejected private draft. The provider can edit and resubmit. |
| Published | Pause | Removed from public results. Saved entries retain a paused status. |
| Draft, pending review, published or paused | Close | Removed from public results without deleting the job or recruitment history. A pending review is canceled. |
| Previously approved paused or closed job | Reopen | Returns to public discovery if the provider remains verified and the vacancies and deadline still qualify. |
| Any owned non-demo listing | Edit | Returns to private draft. Submit and approve the new version to publish it. |
| Published listing reaches its deadline | Time passes | The provider dashboard reports expiration. Public discovery excludes the expired user-created listing. |

Fictional fixtures are read-only in the job-management dashboard and keep their prior demonstration behavior. Public reads require visible moderation, a publication time that has arrived, and, for user-created jobs, an active verified provider, positive vacancies and a future deadline. Account suspension and provider rejection remove affected user-created listings from public discovery.

A saved job is unique to a seeker and listing. It records the public title at save time so a private draft edit does not leak into bookmarks. A paused or closed saved job remains listed with its current status. Dashboard and discovery results reflect the next fetch or page refresh. Applications follow the [Stage 6 workflow](APPLICATION_WORKFLOW.md). Push updates and general job reporting remain separate work.
