# Campus EMS (frontend)

This is the web frontend for our college event management system. It's built for
VIT Bhopal and covers the day-to-day running of campus events: scheduling, venue
booking, and registrations. Students, event managers, and admins each see a
different view after they sign in.

The project is in phase 1, so the frontend is working, but a lot of the data
is still sample data. More on that below.

## What's in here

- **Login** with a college email, Google, or Facebook. Only `@vitbhopal.ac.in`
  accounts are allowed in.
- **Dashboard** as the front page after login, with a different layout for
  students, managers, and admins.
- **Events, event detail, venues, schedule, and admin pages** as route
  placeholders. They exist so the navigation and role checks work, and they
  will be filled in next.

## Tech stack

- React 19 with Vite
- Tailwind CSS 4
- React Router 7

## Getting started

You'll need Node.js 18 or newer.

```bash
cd ems-frontend
npm install
npm run dev
```

Then open http://localhost:5173.

## Environment variables

Sign-in with Google and Facebook needs client IDs. Copy the example file and
fill in your own values:

```bash
cp .env.example .env.local
```

- `VITE_GOOGLE_CLIENT_ID` comes from Google Cloud Console (OAuth client ID,
  Web application). Add `http://localhost:5173` under Authorized JavaScript
  origins.
- `VITE_FACEBOOK_APP_ID` comes from the Facebook developer dashboard.

Vite only reads these at startup, so restart `npm run dev` after you change
them. If the Google client ID is missing, the Google button doesn't show up on
the login page, and the reason is logged to the browser console.

Don't commit `.env.local`. It's already excluded by `.gitignore`.

## Project structure

```
src/
  App.jsx              routes and role-based guards
  main.jsx             app entry, router and auth providers
  config.js            college domain and role names
  context/             AuthContext (sign-in state)
  services/            Google and Facebook sign-in helpers
  utils/               email domain check
  components/          Layout (header and navigation)
  pages/               one file per screen
```

## Current status and known gaps

- **Email sign-in is a development stub.** `requestLogin` in
  `src/context/AuthContext.jsx` accepts any password and doesn't check
  anything against a server. It has to be replaced before this goes anywhere
  public.
- **Google and Facebook tokens are not verified on the client.** The backend
  has to verify them before it trusts the user. The current code only reads
  the claims.
- **Dashboard and events data is hard-coded** in the page files. It will move
  to API calls once the backend is ready.
- **The header is still plain.** It will be restyled to match the login page.

## Scripts

- `npm run dev`: start the dev server
- `npm run build`: build for production into `dist/`
- `npm run preview`: serve the production build locally
- `npm run lint`: run ESLint

## Contributing

Work in small slices: one screen or one feature per branch, then open a pull
request. Keep the college domain check in one place (`utils/emailDomain.js`)
so it doesn't drift.
