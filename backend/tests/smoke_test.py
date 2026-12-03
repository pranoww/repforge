"""End-to-end check against the real Neon Auth + database (dev branch only: it creates test users).

Run from backend/:  NEON_AUTH_BASE_URL=... .venv/bin/python tests/smoke_test.py
"""
from util import api, h, new_user_token

a, b = new_user_token("alice"), new_user_token("bob")

assert api.get("/profile").status_code == 401, "no token must be rejected"
assert api.get("/profile", headers=h(a[:-4] + "AAAA")).status_code == 401, "tampered token must be rejected"
assert api.get("/profile", headers=h(a)).status_code == 404, "new user has no profile"

profile = {"name": "Alice", "height_cm": 170, "fitness_goal": "muscle_gain"}
assert api.put("/profile", headers=h(a), json=profile).status_code == 422, "first save needs weight"
assert api.put("/profile", headers=h(a), json={**profile, "fitness_goal": "bulk", "weight_kg": 70}).status_code == 422

r = api.put("/profile", headers=h(a), json={**profile, "weight_kg": 70.5, "today": "2026-12-02"})
assert r.status_code == 200 and r.json()["weight_kg"] == 70.5, r.text
r = api.put("/profile", headers=h(a), json={**profile, "height_cm": 171})  # update without weight keeps it
assert r.status_code == 200 and r.json()["height_cm"] == 171 and r.json()["weight_kg"] == 70.5, r.text

cats = api.get("/main-categories", headers=h(a)).json()
assert [c["name"] for c in cats][:3] == ["Chest", "Back", "Shoulders"] and len(cats) == 10, cats

# Isolation: Bob sees none of Alice's data.
assert api.get("/profile", headers=h(b)).status_code == 404
assert api.get("/main-categories", headers=h(b)).json() == []

print("smoke test passed")
