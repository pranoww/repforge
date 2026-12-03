"""Security + robustness regression test: forged tokens, cross-user access (IDOR), injection, malformed numbers.
Run: NEON_AUTH_BASE_URL=... .venv/bin/python tests/security_test.py"""
import base64, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); sys.path.insert(0, str(Path(__file__).parent.parent))
from util import new_user_token, h
from fastapi.testclient import TestClient
from main import app
api = TestClient(app, raise_server_exceptions=False)
A = h(new_user_token("probeA")); B = h(new_user_token("probeB"))
def st(r): return r.status_code
api.put("/profile", headers=A, json={"name": "A", "height_cm": 180, "fitness_goal": "muscle_gain", "weight_kg": 80})
api.put("/profile", headers=B, json={"name": "B", "height_cm": 170, "fitness_goal": "weight_loss", "weight_kg": 70})
res = {}
# --- token attacks
hdr = base64.urlsafe_b64encode(json.dumps({"alg": "none", "typ": "JWT"}).encode()).rstrip(b"=").decode()
pl = base64.urlsafe_b64encode(json.dumps({"sub": "00000000-0000-0000-0000-000000000000", "exp": 9999999999}).encode()).rstrip(b"=").decode()
res["alg none"] = st(api.get("/profile", headers={"Authorization": f"Bearer {hdr}.{pl}."}))
tok = A["Authorization"].split()[1]; p = tok.split(".")
forged = json.loads(base64.urlsafe_b64decode(p[1] + "=="))
forged["sub"] = "00000000-0000-0000-0000-000000000001"
res["tampered payload"] = st(api.get("/profile", headers={"Authorization": "Bearer " + p[0] + "." + base64.urlsafe_b64encode(json.dumps(forged).encode()).rstrip(b"=").decode() + "." + p[2]}))
res["no token"] = st(api.get("/workouts"))
res["garbage token"] = st(api.get("/workouts", headers={"Authorization": "Bearer abc.def.ghi"}))
# --- IDOR: B touching A's objects
chest = next(c for c in api.get("/main-categories", headers=A).json() if c["name"] == "Chest")
ex = api.post("/exercises", headers=A, json={"main_category_id": chest["id"], "name": "Bench"}).json()
w = api.post("/workouts", headers=A, json={"performed_on": "2026-12-01"}).json()
we = api.post(f"/workouts/{w['id']}/exercises", headers=A, json={"exercise_id": ex["id"]}).json()
m = api.put("/measurements", headers=A, json={"measured_on": "2026-12-01", "weight_kg": 80}).json()
idor = {
 "get workout": api.get(f"/workouts/{w['id']}", headers=B), "patch workout": api.patch(f"/workouts/{w['id']}", headers=B, json={"notes": "x"}),
 "delete workout": api.delete(f"/workouts/{w['id']}", headers=B), "put sets": api.put(f"/workout-exercises/{we['workout_exercise_id']}/sets", headers=B, json={"sets": []}),
 "delete we": api.delete(f"/workout-exercises/{we['workout_exercise_id']}", headers=B), "get exercise": api.get(f"/exercises/{ex['id']}", headers=B),
 "patch exercise": api.patch(f"/exercises/{ex['id']}", headers=B, json={"name": "x"}), "delete exercise": api.delete(f"/exercises/{ex['id']}", headers=B),
 "get category": api.get(f"/main-categories/{chest['id']}", headers=B), "delete category": api.delete(f"/main-categories/{chest['id']}", headers=B),
 "cat progress": api.get(f"/main-categories/{chest['id']}/progress", headers=B), "ex progress": api.get(f"/exercises/{ex['id']}/progress", headers=B),
 "delete measurement": api.delete(f"/measurements/{m['id']}", headers=B),
 "B creates ex in A's category": api.post("/exercises", headers=B, json={"main_category_id": chest["id"], "name": "x"}),
 "B adds A's exercise to own workout": api.post(f"/workouts/{api.post('/workouts', headers=B, json={'performed_on': '2026-12-01'}).json()['id']}/exercises", headers=B, json={"exercise_id": ex["id"]}),
 "records of A's workout": api.get(f"/records?workout_id={w['id']}", headers=B),
}
res["IDOR (B on A) codes"] = {k: (st(v), v.json() if st(v) == 200 else None) for k, v in idor.items()}
# --- injection / bad input
res["sqli q"] = (st(r := api.get("/workouts?q=' or 1=1 --", headers=A)), len(r.json()))
res["sqli path"] = st(api.get("/workouts/1 or 1=1", headers=A))
res["huge id"] = st(api.get("/workouts/99999999999999999999", headers=A))
res["weight 9999.999"] = st(api.put(f"/workout-exercises/{we['workout_exercise_id']}/sets", headers=A, json={"sets": [{"weight_kg": 9999.999, "reps": 5}]}))
res["weight 1e-9"] = st(api.put(f"/workout-exercises/{we['workout_exercise_id']}/sets", headers=A, json={"sets": [{"weight_kg": 0.000000001, "reps": 5}]}))
res["sort_order 2^40"] = st(api.patch(f"/main-categories/{chest['id']}", headers=A, json={"sort_order": 2**40}))
res["year 1 workout"] = st(api.post("/workouts", headers=A, json={"performed_on": "0001-01-01"}))
res["name 10k chars"] = st(api.post("/main-categories", headers=A, json={"name": "x" * 10000}))
res["xss name stored as text"] = api.post("/main-categories", headers=A, json={"name": "<img src=x onerror=alert(1)>"}).json().get("name")
res["51 sets"] = st(api.put(f"/workout-exercises/{we['workout_exercise_id']}/sets", headers=A, json={"sets": [{"weight_kg": 1, "reps": 1}] * 51}))
res["body_fat 99.99"] = st(api.put("/measurements", headers=A, json={"measured_on": "2026-12-02", "body_fat_pct": 99.99}))
res["waist 999.99"] = st(api.put("/measurements", headers=A, json={"measured_on": "2026-12-03", "waist_cm": 999.99}))
res["height 299.999"] = st(api.put("/profile", headers=A, json={"name": "A", "height_cm": 299.999, "fitness_goal": "muscle_gain"}))
res["analytics weeks=1000"] = st(api.get("/analytics?weeks=1000", headers=A))
res["docs public"] = st(api.get("/docs")), st(api.get("/openapi.json"))
extra = {
 "weight 'abc'": api.put(f"/workout-exercises/{we['workout_exercise_id']}/sets", headers=A, json={"sets": [{"weight_kg": "abc", "reps": 5}]}),
 "weight true": api.put(f"/workout-exercises/{we['workout_exercise_id']}/sets", headers=A, json={"sets": [{"weight_kg": True, "reps": 5}]}),
 "weight 'NaN'": api.put(f"/workout-exercises/{we['workout_exercise_id']}/sets", headers=A, json={"sets": [{"weight_kg": "NaN", "reps": 5}]}),
 "weight 1e999": api.put(f"/workout-exercises/{we['workout_exercise_id']}/sets", headers=A, json={"sets": [{"weight_kg": "1e999", "reps": 5}]}),
 "weight 72.555 (ok)": api.put(f"/workout-exercises/{we['workout_exercise_id']}/sets", headers=A, json={"sets": [{"weight_kg": 72.555, "reps": 5}]}),
 "measure weight 699.996": api.put("/measurements", headers=A, json={"measured_on": "2026-12-04", "weight_kg": 699.996}),
 "measure weight 0.001": api.put("/measurements", headers=A, json={"measured_on": "2026-12-04", "weight_kg": 0.001}),
 "waist 0.01": api.put("/measurements", headers=A, json={"measured_on": "2026-12-04", "waist_cm": 0.01}),
 "waist 72.5 (ok)": api.put("/measurements", headers=A, json={"measured_on": "2026-12-04", "waist_cm": 72.5}),
 "analytics today=0001-01-01": api.get("/analytics?today=0001-01-01", headers=A),
 "dob 1850": api.put("/profile", headers=A, json={"name": "A", "height_cm": 180, "fitness_goal": "muscle_gain", "date_of_birth": "1850-01-01"}),
}

assert res["alg none"] == res["tampered payload"] == res["no token"] == res["garbage token"] == 401, res
codes = res["IDOR (B on A) codes"]
assert all(c == 404 for k, (c, _) in codes.items() if k != "records of A's workout"), codes
assert codes["records of A's workout"] == (200, []), codes
assert res["sqli q"] == (200, 0) and res["xss name stored as text"] == "<img src=x onerror=alert(1)>"
assert res["docs public"] == (404, 404)
bad = ["weight 9999.999", "sort_order 2^40", "year 1 workout", "name 10k chars", "51 sets", "analytics weeks=1000", "sqli path"]
assert all(res[k] == 422 for k in bad), {k: res[k] for k in bad}
assert all(v.status_code == (200 if "ok" in k else 422) for k, v in extra.items()), {k: v.status_code for k, v in extra.items()}
assert extra["weight 72.555 (ok)"].json()[0]["weight_kg"] == 72.56
print("security test passed")
