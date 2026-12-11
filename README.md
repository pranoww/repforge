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

<img src="docs/screenshots/desktop-home.png" alt="RepForge home screen: the next split day to train, the other days, this week's workouts and latest records" width="100%">

</div>

## Why RepForge

Most workout apps are built for browsing on a sofa. RepForge is built for the 90 seconds between sets: one hand, sweaty thumbs, no time to type. Last session's numbers are already filled in, your next split day starts in one tap, and every screen has a single obvious next action.

## Features

### Logging that gets out of your way
- **Workout split.** Pick a preset (for example push, pull, legs) or build your own days during a short first-run setup. Home suggests the day after the one you trained last; one tap starts it with that day's exercises in order.
- **Pre-filled sets.** Each exercise shows what you lifted last time. Tick a set to save it, or fill every row with "Same as last time".
- **Fast entry.** Large ±2.5 kg and ±1 rep steppers, autosave on every tick, typed numbers kept on the device until the workout is finished.
- **Rest timer** that starts when you tick a set, keeps time while the phone sleeps and vibrates when it's done.
- **Set types.** Working, warm-up, drop and failure sets. Warm-up sets never count towards records or volume.
- **Finish summary** with time, sets, volume and any personal records you just set.

### Progress you can actually see
- **Automatic personal records.** Heaviest weight, most reps, best estimated one-rep max (Epley) and highest volume.
- **Progress tab.** Totals for 4 weeks, 12 weeks, 6 months or a year; weekly volume; body weight; strength trends for your most trained lifts; and every past workout.
- **Muscle map.** A front and back figure shaded by average working sets per week. Tap a muscle for that body part's sets and volume per week, its exercises and recent sessions.
- **Exercise progress.** Est. 1RM, top weight and volume chart, records and session history, with a "Log it now" button.

### Body tracking
- A one-field weigh-in on the Profile tab, plus a full history of weight and tape measurements (waist, chest, arm, thigh, hip, neck), one entry per day.
- **7-day rolling average** smooths out daily water-weight noise, with a 30-day change at a glance.

### Organised your way
- **Body parts → exercises → workouts → sets.** Exercises are listed by split day (in order) or by body part; tap one to log it now. Rename, move, reorder and delete sit in a small ⋯ menu.
- **History stays.** Body parts and exercises you have trained are archived, not erased; deleting a workout or a weigh-in removes it.

## Screenshots

| Home | Workout logger |
| --- | --- |
| <img src="docs/screenshots/mobile-home.png" alt="Home on a phone: up next split day with a start button, other days and this week"> | <img src="docs/screenshots/mobile-workout.png" alt="Workout logger with last time's numbers, kg and reps inputs, done ticks and steppers"> |
| **Progress and muscle map** | **Exercise progress** |
| <img src="docs/screenshots/mobile-progress.png" alt="Progress: totals for 12 weeks and a front and back muscle map"> | <img src="docs/screenshots/mobile-exercise-progress.png" alt="Bench press progress: est. 1RM, heaviest, best set and a 6-month chart"> |
| **Exercises** | **Profile** |
| <img src="docs/screenshots/mobile-exercises.png" alt="Exercises grouped by body part, each with a log button"> | <img src="docs/screenshots/mobile-profile.png" alt="Profile: today's weight, workout split and details"> |

### On a larger screen

<p align="center">
  <img src="docs/screenshots/desktop-progress.png" alt="Progress on desktop with the muscle map and sets per body part" width="49%">
  &nbsp;
  <img src="docs/screenshots/landing.png" alt="Public landing page" width="49%">
</p>

The interface is mobile-first with 44px+ touch targets, a bottom tab bar on phones, an icon rail on tablets and a full sidebar on desktop. The workout logger and first-run setup are full screen, without tabs.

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
- Node.js 20.9+ and Python 3.12+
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
NEON_AUTH_BASE_URL=... .venv/bin/python tests/split_test.py      # workout split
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
  src/app/page.js       public landing page
  src/app/auth/         sign-in and sign-up
  src/app/(app)/        tabbed app: dashboard (home), progress (+ body-parts/[id], exercises/[id]),
                        exercises, profile (+ body, edit, split); old URLs redirect here
  src/app/(focus)/      full screen, no tabs: workouts/[id] (logger), onboarding
  src/components/       one folder per area; the screen folders have a loadX.js data loader and their views:
                        home, workout, progress, exercises, profile, body, charts, shell, ui
  src/lib/data.js       server actions: the only data access layer (calls FastAPI via api.js)
  src/lib/              splits, dates, ranges and starter exercises
backend/
  main.py               app setup and profile
  workouts.py           body parts, exercises, workouts and sets
  split.py              workout split: ordered days with body parts and exercises
  body.py               body measurements
  progress.py           records, analytics, dashboard and progress
  auth.py               JWT verification
  db.py                 connection pool
  validation.py         shared input types and bounds
  migrate.py            applies migrations/*.sql in order
  seed_demo.py          demo data for a development account
  migrations/           numbered SQL migrations
  tests/                API, split, progress and security tests
docs/screenshots/       images used in this README
```

## Data model

`user_profiles` · `body_measurements` · `main_categories` (body parts) · `exercises` · `workouts` · `workout_exercises` · `exercise_sets` · `splits` · `split_days` · `split_day_body_parts` · `split_day_exercises`

Every row belongs to one user. Body parts and exercises with history are archived, not erased; deleted workouts and weigh-ins are removed.

## Contributing

Issues and pull requests are welcome. For larger changes, please open an issue first to discuss what you would like to change. Before submitting, make sure `npm run lint` and `npm run build` pass in `frontend/` and the backend tests pass.

## License

RepForge is open source under the [MIT License](LICENSE).

The muscle map artwork is adapted from [react-body-highlighter](https://github.com/giavinh79/react-body-highlighter) (MIT, © 2020 GV79).
