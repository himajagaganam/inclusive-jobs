# Technology stack explained

## Stage 1

- React and React DOM define UI components and render them into the browser.
- Vite serves the frontend during development and bundles production assets. Its React plugin handles React-specific development integration.
- Tailwind CSS generates styles from utility classes through its Vite plugin.
- React Router chooses a component based on the browser URL.
- Node.js runs the backend. Express matches HTTP requests to handlers and sends JSON responses.
- npm workspaces let the frontend and backend declare their own dependencies while sharing a root lockfile. concurrently starts both development processes from one command.
- Node.js provides environment file loading, the test runner, assertions and the HTTP client used by the test.

## Stage 2 and planned technologies

Stage 2 defines a PostgreSQL schema for Neon. The pg package pools connections and uses parameterized SQL so user values are supplied separately from query text. bcrypt hashes passwords during opt-in demo seeding. JWT authentication is planned for a later stage. Render is the deployment target and GitHub is the intended remote repository host.

## Stage 3 authentication libraries

- `jsonwebtoken` signs expiring tokens and checks signatures and claims.
- `cookie-parser` reads incoming HTTP cookies.
- `helmet` sets security-related HTTP headers.
- `express-rate-limit` throttles repeated authentication attempts.
- `bcrypt`, already installed for development seeding, salts and hashes new passwords and verifies login attempts.

## Stage 4.1

i18next and react-i18next resolve interface phrases by language. CSS custom properties drive themes, typography and motion. The browser Web Speech API can recognize speech or read text where available. These adapters require no application audio storage or paid translation dependency.

## Stage 7 accessibility and localization

Stage 7 uses the existing i18next resources with BCP 47 locales and the browser Intl APIs for locale-sensitive labels and displays. Native dialog and Web Speech APIs provide modal interaction and optional speech. Typed commands use the same parser regardless of speech availability.

## Stage 8 recommendations and analytics

JavaScript applies a weighted comparison to PostgreSQL records. SQL computes counts with scoped joins and aggregates. React renders labeled bars from existing CSS and native HTML. This stage uses no new framework or paid model. Future bundle work can split locale resources and move less-used modules out of the initial entry.
