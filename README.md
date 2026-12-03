# RepForge

Gym workout and body progress tracker.

```
frontend/   Next.js (JavaScript) + Tailwind; Neon Auth sign-in
backend/    FastAPI; owns the database: migrations/*.sql applied by migrate.py
```

## Run locally

```bash
# 1. Fill in frontend/.env.local and backend/.env (templates: .env.example)

# 2. Backend
cd backend
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python migrate.py            # apply new migrations/*.sql to Neon
.venv/bin/fastapi dev main.py          # http://localhost:8000/docs

# 3. Frontend (second terminal)
cd frontend
npm install
npm run dev                            # http://localhost:3000
```

The browser never calls FastAPI. Server actions call it through `src/lib/api.js`, which sends the user's Neon Auth token (`Authorization: Bearer …`); FastAPI verifies it and scopes every query to that user.

## Deploy (Vercel)

Two Vercel projects from this repo: root directory `frontend` and root directory `backend`.
Set the same env vars there; set `BACKEND_URL` in the frontend project to the backend's URL.

## Database changes

Add a new numbered file to `backend/migrations/` (e.g. `002_add_goals.sql`) and run `python migrate.py`.
Never edit a file that was already applied. Never touch the `neon_auth` schema: Neon Auth owns it.
