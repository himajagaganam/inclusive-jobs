# InclusiveJobs design system

The public pages, account forms and dashboard shell use the same visual language and navigation. The brand mark pairs an open doorway with the amber accent.

| Token | Value and use |
|---|---|
| Primary | `#164E63` for buttons, links and dashboard navigation |
| Secondary | `#0F766E` for supporting accents and status icons |
| Accent | `#F59E0B` for decorative details, with dark amber text on pale demo labels |
| Background and surface | `#F8FAFC` page canvas and `#FFFFFF` cards and controls |
| Text | `#0F172A` headings and body, with `#475569` secondary text |
| Typography | Inter if installed locally, then Segoe UI and system sans-serif |
| Space | Responsive page gutters from 1.1 to 2 rem and section spacing from 2.5 to 4.75 rem |
| Corners and depth | 0.875 rem surface radius, thin outlines, and a soft shadow for the hero search |
| Focus | A 3 px outline with an offset, with amber on dark surfaces |

The shared CSS defines button variants, field controls, cards, badges, alerts and status panels. The React `Status` component handles loading, error with retry, and empty states. `JobCard` shows the available job data and identifies fictional fixtures. `DashboardShell` provides breadcrumbs, identity, role-specific navigation and logout.

At 64 rem the public navigation becomes a disclosure menu. At 48 rem the hero, filters and detail columns stack, and the dashboard sidebar becomes a disclosure menu. At 34 rem job cards and the search controls use a single column.
