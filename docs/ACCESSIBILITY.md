# Accessibility foundation

- The site uses a single primary content landmark, a keyboard-visible skip link and headings that describe each page.
- Route changes focus the main content so keyboard users can continue from the new page. The mobile header uses a button with an expanded state and closes with Escape.
- Forms use native labels, named controls, focus outlines, and text errors. The password visibility control has a name that changes with its action.
- Filter changes update a live result count. Loading and error states include text, and errors offer retry where applicable.
- Workplace features include a visible status label and an icon. The label carries the meaning independently of color.
- Layouts reflow at narrower widths. The loading indicator respects reduced-motion preferences.
- `SiteLayout` is the shared place for an accessibility toolbar in a future stage.

Automated scans and keyboard smoke checks help catch regressions. Formal WCAG certification, comprehensive assistive-technology testing, multilingual controls, and voice assistance remain outside this stage.

## Stage 4 verification

Headless Edge checked keyboard skip navigation, Escape dismissal of the mobile menu, accessible form controls, and layout reflow at 1440 px and 390 px. axe found zero violations in seven audited views across the homepage, jobs discovery, job details, login and dashboard. The dashboard and registration checks used a rollback-only test schema.
