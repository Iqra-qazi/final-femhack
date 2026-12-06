# Sahulat frontend

React + Vite frontend for Sahulat, with a bilingual landing page and backend-compatible auth forms.

## Run locally

```powershell
Set-Location frontend
npm install
Copy-Item .env.example .env
npm run dev
```

## Environment

- `VITE_API_URL` — base URL for the Express API; local development uses `http://localhost:5000`.

Vite reads `VITE_` variables at startup, so restart the dev server after changing `.env`.

## AI tools

GitHub Copilot was used to assist with implementation and review; no other AI tools were used.

## Known limitations

- The backend issues a JWT, but the current frontend auth context does not persist or attach it; auth state is in memory only and does not survive refresh.
- The backend now supports Customer, Provider, and Admin registration; admin signup requires the configured invite code.
- Route guards are frontend-only placeholders, not authorization for protected backend data.
- Registration sends the backend's required `name`, `email`, `phone`, `password`, and exact role values; Admin signup also sends `inviteCode`.
- The `/become-provider` route is still a placeholder.
- The booking tracker and statistics are demo data; this landing page does not call the backend yet.
- Wallet, verification, and notification copy is informational UI, not a live payment or verification flow.
- Google Fonts require network access; local system fallbacks are configured.
- No automated test suite is configured; the production build and responsive browser checks are run manually.

## Project files

- `index.html` — Vite's HTML entry point and browser metadata.
- `public/favicon.svg` — Sahulat's vector browser icon.
- `src/main.jsx` — mounts the React application and imports global styles.
- `src/App.jsx` — mounts auth state and declares the landing, auth, and protected routes.
- `src/index.css` — loads Google Fonts, Tailwind layers, Urdu typography, and reduced-motion defaults.
- `src/context/AuthContext.jsx` — calls the existing auth endpoints and holds the user in memory for the current page session.
- `src/hooks/useAuthLanguage.js` — switches auth and dashboard copy between English and Urdu and updates document direction.
- `src/lib/api.js` — creates the Axios client and clears in-memory auth on 401 responses.
- `src/lib/authErrors.js` — maps known backend validation responses to localized messages.
- `src/components/AuthLayout.jsx` — provides the bilingual auth layout, animated brand panel, and language toggle.
- `src/components/ProtectedRoute.jsx` — guards routes, renders the not-allowed view, and redirects by returned role when available.
- `src/components/Reveal.jsx` — reveals children on scroll and honors reduced-motion preferences.
- `src/components/Navbar.jsx` — renders responsive navigation and the English/Urdu direction toggle.
- `src/components/Hero.jsx` — renders the bilingual hero and animated booking tracker.
- `src/components/ServicesMarquee.jsx` — displays a pausable, looping list of popular services.
- `src/components/Services.jsx` — renders the four service category cards with animated reveals.
- `src/components/HowItWorks.jsx` — shows the booking lifecycle with a scroll-triggered timeline.
- `src/components/Trust.jsx` — explains provider verification, live updates, and wallet safety.
- `src/components/Stats.jsx` — animates clearly labeled demo metrics when they enter view.
- `src/components/ProviderCTA.jsx` — presents the provider signup call to action and three onboarding steps.
- `src/components/FAQ.jsx` — provides a keyboard-accessible, animated FAQ accordion.
- `src/components/Footer.jsx` — renders localized footer links, language toggle, and event credit.
- `src/components/PlaceholderPage.jsx` — shared presentational shell for unfinished pages.
- `src/pages/Landing.jsx` — stores the selected language and composes the landing page sections.
- `src/pages/Login.jsx` — validates and submits email/password using React Hook Form.
- `src/pages/Register.jsx` — validates required fields and submits Customer, Provider, or invite-gated Admin registration.
- `src/pages/AuthDashboard.jsx` — renders the protected welcome/logout placeholder.
- `src/pages/BecomeProvider.jsx` — placeholder provider onboarding route.
- `src/lib/i18n.js` — stores English and Urdu interface copy.
- `src/hooks/.gitkeep` — keeps the hooks folder ready for future custom hooks.
- `src/assets/.gitkeep` — keeps the assets folder ready for future static assets.
- `tailwind.config.js` — defines the Sahulat palette, font families, line height, and animation utilities.
- `postcss.config.js` — enables Tailwind and Autoprefixer in the CSS pipeline.
- `.env.example` — documents the frontend API base URL setting.
- `package.json` — frontend scripts and React, routing, HTTP, forms, and styling dependencies.
