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

## Stage 4.1 controls

The global dialog combines five themes, adjustable text size, line height, letter and word spacing, font choices, link highlighting, reduced motion and easy-read summaries. Easy-read changes supported introductory and job guidance copy. It leaves employer-authored detail available in its original wording. Native dialog focus containment and Escape closing support keyboard use. The default theme respects browser preferences for reduced motion and default text size.

Settings are stored on the device in validated, non-sensitive keys. The toolbar never asks for medical or disability information. [WCAG 2.2 Level AA](https://www.w3.org/TR/WCAG22/) is the project target. Automated checks supplement manual keyboard and assistive-technology reviews.

## Stage 6 recruitment

Application previews, status history, offers, interview details, accommodations and consent use labeled native controls, visible confirmation, text statuses, and in-app notifications. Interview dates and instructions are written out. Preferences and English, Telugu and Hindi resources remain active in all dashboards. Physical assistive technology evaluation is still needed.

## Stage 7 accessibility and localization

The toolbar exposes independent letter, word and line spacing and text sizes from 100% to 200%. Preferences combine and persist locally. The Accessibility help page explains keyboard navigation, typed alternatives, dictation, accommodations and reporting an accessibility barrier. See [the testing record](ACCESSIBILITY_TESTING.md) for observed coverage and remaining manual checks.

## Stage 10.1 résumé builder

The résumé builder uses labeled fields, keyboard-operable steps, focused headings, accessible confirmation, and a semantic preview. The preview prints only résumé content. See [Résumé builder](RESUME_BUILDER.md).
