# Campus EMS

A college event management system for VIT Bhopal. It handles the full life of a
campus event: scheduling it, booking a venue, checking for clashes, and taking
student registrations. Students, event managers, and admins each get their own
view after they sign in with their college email.

This is a phase 1 build made by one person over about two weeks, so expect rough
edges and sample data in places. The goal for phase 1 is a working web app that
covers the core flows end to end.

## What's in this repo

```
ems-frontend/                              React + Vite web app (the main codebase)
campusems_college_event_management_system.tsx   single-file React prototype used for layout and flow
Info.txt                                   project requirements and planned backend stack
```

**`ems-frontend/`** is the app you run. It has a working login page (email, Google,
or Facebook, limited to college accounts), a role-aware dashboard, and placeholder
pages for events, venues, schedules, and admin. See its own README for setup.

**The `.tsx` prototype** is a single-file version of the app with mock data. It
includes the conflict checking for venues and times, student registration with a
confirmation step, a calendar view, a venue timeline, CSV export, and separate
screens for students, managers, and admins. It's the reference for what the full
app should do. It isn't wired into the frontend yet.

**`Info.txt`** lists the planned backend: Python 3 with Django, SQLite during
development, and PostgreSQL for the final version. It also mentions a CSV export
and Django's built-in test framework.

## Current status

- Login and the post-login dashboard work in `ems-frontend`.
- Email sign-in is a development stub. It doesn't check a password on a server.
- Google and Facebook sign-in need client IDs in `.env.local`. Without them, the
  Google button stays hidden and the Facebook button is still shown.
- Events, venues, schedule, and admin screens are placeholders in the frontend.
- The backend hasn't been started yet.

## Open decisions

The spec in `Info.txt` describes a Django backend with Django templates for the
frontend. The app that exists uses React. Right now the frontend is React and the
backend is planned. Those two plans need to be reconciled before the backend is
built, and this README will be updated once that's decided.

## Getting started

```bash
cd ems-frontend
npm install
npm run dev
```

Open http://localhost:5173. Environment variables and the rest of the frontend
setup are in `ems-frontend/README.md`.

## Contributing

Work in small slices, one screen or feature per branch, and open a pull request
into `main`. Keep the college domain check in one place
(`ems-frontend/src/utils/emailDomain.js`).
