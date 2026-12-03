<div align="center">

# RepForge

**A workout and body progress tracker built for the gym floor.**
Log every set in seconds, see every personal record, and watch your strength and body weight trend over time.

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-149ECA?style=flat-square&logo=react&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-0F172A?style=flat-square&logo=tailwindcss&logoColor=38BDF8)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/Neon_Postgres-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploys_on-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)

<img src="docs/screenshots/dashboard.png" alt="RepForge home screen: start or repeat a workout, weekly stats, muscle map and recent personal records" width="100%">

</div>

## Why RepForge

Most workout apps are built for browsing on a sofa. RepForge is built for the 90 seconds between sets: one hand, sweaty thumbs, no time to type. Last session's numbers are already filled in, a whole workout can be repeated in one tap, and every screen has a single obvious next action.

## Features

### Logging that gets out of your way
- **Pre-filled sets.** Opening an exercise shows exactly what you lifted last time, ready to confirm or adjust.
- **Repeat a workout in one tap.** Start today's session as a copy of a previous one.
- **Steppers and quick picks.** Nudge weight and reps with large buttons, pick frequent exercises from chips, and use the built-in rest timer.
- **Warm-up sets** are tracked separately and never count towards records or volume.

### Progress you can actually see
- **Automatic personal records.** Heaviest weight, most reps, best estimated one-rep max (Epley) and highest volume, detected as you log.
- **Analytics.** Weekly volume, sets per body part, and strength trends for your top lifts over 4 weeks, 12 weeks, 6 months or a year.
- **Muscle map.** A front and back anatomy view coloured by this week's sets. Tap any muscle to open its weekly trend, exercises and recent history.
- **Exercise pages.** Progress chart (est. 1RM, top weight, volume), records timeline and full session history.

### Body tracking
- Log body weight, body fat and measurements (waist, chest, arm and more), one entry per day.
- **7-day rolling average** smooths out daily water-weight noise, with a 30-day change at a glance.

### Organised your way
- **Body parts → exercises → workouts → sets.** Every level can be created, renamed and archived.
- **Nothing is ever lost.** Deleting archives a record instead of erasing your training history.
- **History** with search, date filters and body-part filters.

## Screenshots

| Workout logging | Analytics |
| --- | --- |
| <img src="docs/screenshots/workout.png" alt="Workout screen with sets, previous numbers and personal records"> | <img src="docs/screenshots/analytics.png" alt="Analytics: weekly volume, sets per body part and strength trends"> |
| **Muscle map with body-part drill-down** | **Exercise progress** |
| <img src="docs/screenshots/body-map.png" alt="Muscle map with Legs selected and its weekly trend panel"> | <img src="docs/screenshots/exercise.png" alt="Bench press progress chart, records and stats"> |
| **Body measurements** | **Landing page** |
| <img src="docs/screenshots/body.png" alt="Body measurements with 7-day average"> | <img src="docs/screenshots/landing.png" alt="Public landing page"> |

### On your phone

<p align="center">
  <img src="docs/screenshots/mobile-dashboard.png" alt="Home on mobile" width="30%">
  &nbsp;
  <img src="docs/screenshots/mobile-workout.png" alt="Workout on mobile" width="30%">
  &nbsp;
  <img src="docs/screenshots/mobile-analytics.png" alt="Analytics on mobile" width="30%">
</p>

The interface is mobile-first with 44px+ touch targets, a bottom tab bar on phones, an icon rail on tablets and a full sidebar on desktop.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 16 (App Router, server components, server actions), React 19, JavaScript |
| Styling | Tailwind CSS 4 with design tokens, Lucide icons |
| Charts | Recharts, loaded lazily |
| Backend | FastAPI (Python), Pydantic validation |
| Database | Neon serverless Postgres, plain SQL migrations, psycopg connection pool |
| Auth | Neon Auth (Better Auth): email and password, JWT verified by the API |
| Hosting | Vercel (frontend and API as two projects) |

## Architecture

```mermaid
flowchart LR
    B[Browser] -->|pages and server actions| N[Next.js on Vercel]
    N -->|sign-in, sessions| A[Neon Auth]
    N -->|Bearer JWT, server-side only| F[FastAPI on Vercel]
    F -->|verifies JWT via JWKS| A
    F -->|parameterised SQL| P[(Neon Postgres)]
```

- The browser never talks to the API directly. Server actions in `frontend/src/lib/data.js` call FastAPI with the signed-in user's token, so the token never reaches client-side code.
- FastAPI verifies every token (EdDSA signature, issuer, audience, expiry) and scopes **every** query to that user. Composite foreign keys make it impossible to link one user's rows to another's.

## Security

- Session cookies are `HttpOnly`, `Secure` and `SameSite=Lax`.
- Sign-in is rate-limited, sign-in errors never reveal whether an account exists, and cross-site auth requests are rejected.
- Strict security headers: Content-Security-Policy, `X-Frame-Options: DENY`, `nosniff`, a strict referrer policy and a locked-down permissions policy.
- All SQL is parameterised, all input is validated and bounded, and IDs are checked before use.
- API documentation is disabled in production.
- A dedicated test suite (`backend/tests/security_test.py`) covers cross-user access, malformed input and forged tokens.

## Getting started

### Prerequisites
- Node.js 20+ and Python 3.12+
- A [Neon](https://neon.tech) project with Neon Auth enabled

### 1. Configure environment variables

Copy the templates and fill them in:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

| Variable | Where | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | backend | Pooled Neon connection string used by the API |
| `DATABASE_URL_UNPOOLED` | backend | Direct connection string used for migrations |
| `NEON_AUTH_JWKS_URL` | backend | Public keys used to verify user tokens |
| `BACKEND_URL` | frontend | Base URL of the FastAPI service |
| `NEON_AUTH_BASE_URL` | frontend | Your Neon Auth endpoint |
| `NEON_AUTH_COOKIE_SECRET` | frontend | Random secret of 32+ characters for session cookies |
| `NEXT_PUBLIC_SITE_URL` | frontend | Public site URL for metadata and Open Graph |

### 2. Run the backend

```bash
cd backend
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python migrate.py          # apply migrations/*.sql
.venv/bin/fastapi dev main.py        # http://localhost:8000
```

### 3. Run the frontend

```bash
cd frontend
npm install
npm run dev                          # http://localhost:3000
```

### Optional: demo data

Fill a development account with 12 weeks of realistic training and body data (and remove it again later):

```bash
cd backend
.venv/bin/python seed_demo.py you@example.com
.venv/bin/python seed_demo.py you@example.com --remove
```

## Tests

The backend tests run against a development database branch and create their own throwaway users:

```bash
cd backend
NEON_AUTH_BASE_URL=... .venv/bin/python tests/smoke_test.py
NEON_AUTH_BASE_URL=... .venv/bin/python tests/phase2_test.py     # logging
NEON_AUTH_BASE_URL=... .venv/bin/python tests/phase3_test.py     # progress, analytics
NEON_AUTH_BASE_URL=... .venv/bin/python tests/security_test.py
```

Frontend checks: `npm run lint` and `npm run build`.

## Deployment

Create two Vercel projects from this repository, with root directories `frontend` and `backend`.

1. Set the environment variables above in each project. Point `BACKEND_URL` at the deployed API, use a new `NEON_AUTH_COOKIE_SECRET`, and use your production database branch.
2. Run `migrate.py` against the production branch.
3. Add your production domain to Neon Auth's trusted domains.
4. Deploy both projects in the same region as your Neon database for the lowest latency.

## Project structure

```
frontend/
  src/app/(app)/        signed-in app: dashboard, workouts, analytics, history, exercises, body
  src/app/auth/         sign-in and sign-up
  src/components/       navigation, dialogs and shared UI
  src/lib/data.js       server actions: the only data access layer
backend/
  main.py               app setup and profile
  workouts.py           body parts, exercises, workouts and sets
  body.py               body measurements
  progress.py           records, analytics, dashboard and progress
  auth.py               JWT verification
  migrations/           numbered SQL migrations
  tests/                API, progress and security tests
docs/screenshots/       images used in this README
```

## Data model

`user_profiles` · `body_measurements` · `main_categories` (body parts) · `exercises` · `workouts` · `workout_exercises` · `exercise_sets`

Every row belongs to one user, and history is archived, never deleted.

## Contributing

Issues and pull requests are welcome. For larger changes, please open an issue first to discuss what you would like to change. Before submitting, make sure `npm run lint` and `npm run build` pass in `frontend/` and the backend tests pass.

## License

RepForge is open source under the [MIT License](LICENSE).

The muscle map artwork is adapted from [react-body-highlighter](https://github.com/giavinh79/react-body-highlighter) (MIT, © 2020 GV79).
