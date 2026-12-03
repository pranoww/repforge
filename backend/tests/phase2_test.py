"""Phase 2 end-to-end: body parts, exercises, workouts, sets, previous performance, history, isolation.
Run from backend/:  NEON_AUTH_BASE_URL=... .venv/bin/python tests/phase2_test.py
"""
from util import api, h, new_user_token

a, b = new_user_token("p2a"), new_user_token("p2b")
A, B = h(a), h(b)
ok = lambda r, code=200: (r.status_code == code) or (_ for _ in ()).throw(AssertionError(f"{r.status_code} {r.text}"))  # noqa: E731

ok(api.put("/profile", headers=A, json={"name": "A", "height_cm": 175, "fitness_goal": "muscle_gain", "weight_kg": 75}))
chest = next(c for c in api.get("/main-categories", headers=A).json() if c["name"] == "Chest")

# Body parts CRUD
r = api.post("/main-categories", headers=A, json={"name": "Neck"}); ok(r, 201); neck = r.json()
ok(api.post("/main-categories", headers=A, json={"name": "neck"}), 409)  # case-insensitive duplicate
ok(api.patch(f"/main-categories/{neck['id']}", headers=A, json={"name": "Neck & Traps"}))
assert api.delete(f"/main-categories/{neck['id']}", headers=A).json() == {"result": "deleted"}  # empty → hard delete

# Exercises CRUD
r = api.post("/exercises", headers=A, json={"main_category_id": chest["id"], "name": "Bench Press"}); ok(r, 201); bench = r.json()
ok(api.post("/exercises", headers=A, json={"main_category_id": chest["id"], "name": "bench press"}), 409)
r = api.post("/exercises", headers=A, json={"main_category_id": chest["id"], "name": "Cable Fly"}); ok(r, 201); fly = r.json()
ok(api.patch(f"/exercises/{fly['id']}", headers=A, json={"description": "slow"}))

all_ex = api.get("/exercises", headers=A).json()
assert {e["name"] for e in all_ex} == {"Bench Press", "Cable Fly"} and all_ex[0]["main_category_name"] == "Chest"
assert api.get("/exercises", headers=B).json() == []

# Workout 1 (older) with sets
w1 = api.post("/workouts", headers=A, json={"performed_on": "2026-11-28"}).json()
item = api.post(f"/workouts/{w1['id']}/exercises", headers=A, json={"exercise_id": bench["id"]}).json()
assert item["previous"] is None and item["sets"] == []
sets1 = [{"weight_kg": 70, "reps": 10}, {"weight_kg": 70, "reps": 9}, {"weight_kg": 65, "reps": 12, "set_type": "working"}]
r = api.put(f"/workout-exercises/{item['workout_exercise_id']}/sets", headers=A, json={"sets": sets1}); ok(r)
assert [s["set_number"] for s in r.json()] == [1, 2, 3]
ok(api.put(f"/workout-exercises/{item['workout_exercise_id']}/sets", headers=A, json={"sets": [{"weight_kg": -1, "reps": 5}]}), 422)
ok(api.patch(f"/workouts/{w1['id']}", headers=A, json={"finished": True, "notes": "felt strong"}))

# Workout 2 (newer): previous performance pre-fill comes from workout 1
w2 = api.post("/workouts", headers=A, json={"performed_on": "2026-12-02"}).json()
item2 = api.post(f"/workouts/{w2['id']}/exercises", headers=A, json={"exercise_id": bench["id"]}).json()
assert item2["previous"]["performed_on"] == "2026-11-28" and [s["reps"] for s in item2["previous"]["sets"]] == [10, 9, 12], item2
ok(api.put(f"/workout-exercises/{item2['workout_exercise_id']}/sets", headers=A, json={"sets": [{"weight_kg": 72.5, "reps": 10}]}))
full = api.get(f"/workouts/{w2['id']}", headers=A).json()
assert full["exercises"][0]["sets"][0]["weight_kg"] == 72.5 and full["exercises"][0]["previous"]["performed_on"] == "2026-11-28"
# Workout 1 viewed later must NOT treat workout 2 as its "previous"
assert api.get(f"/workouts/{w1['id']}", headers=A).json()["exercises"][0]["previous"] is None

# Exercise history + body part view
ex = api.get(f"/exercises/{bench['id']}", headers=A).json()
assert [h_["performed_on"] for h_ in ex["history"]] == ["2026-12-02", "2026-11-28"] and ex["main_category"]["name"] == "Chest"
bp = api.get(f"/main-categories/{chest['id']}", headers=A).json()
bench_row = next(e for e in bp["exercises"] if e["id"] == bench["id"])
assert bench_row["session_count"] == 2 and bench_row["last_performed_on"] == "2026-12-02", bench_row

# History filters
hist = api.get("/workouts", headers=A).json()
assert [w["id"] for w in hist] == [w2["id"], w1["id"]] and hist[1]["exercises"][0]["best_set"] == {"weight_kg": 70, "reps": 10}
assert [w["id"] for w in api.get("/workouts?from=2026-12-01", headers=A).json()] == [w2["id"]]
assert [w["id"] for w in api.get("/workouts?q=bench", headers=A).json()] == [w2["id"], w1["id"]]
assert [w["id"] for w in api.get("/workouts?q=strong", headers=A).json()] == [w1["id"]]
back = next(c for c in api.get("/main-categories", headers=A).json() if c["name"] == "Back")
assert api.get(f"/workouts?main_category_id={back['id']}", headers=A).json() == []

# Isolation: B can't read or touch A's data
ok(api.get(f"/workouts/{w1['id']}", headers=B), 404)
ok(api.get(f"/exercises/{bench['id']}", headers=B), 404)
ok(api.put(f"/workout-exercises/{item['workout_exercise_id']}/sets", headers=B, json={"sets": []}), 404)
ok(api.post("/exercises", headers=B, json={"main_category_id": chest["id"], "name": "Sneaky"}), 404)
wb = api.post("/workouts", headers=B, json={"performed_on": "2026-12-02"}).json()
ok(api.post(f"/workouts/{wb['id']}/exercises", headers=B, json={"exercise_id": bench["id"]}), 404)
ok(api.delete(f"/main-categories/{chest['id']}", headers=B), 404)
assert api.get("/workouts", headers=B).json()[0]["id"] == wb["id"] and len(api.get("/workouts", headers=B).json()) == 1

# Deletes keep history: exercise with history → archived; body part with exercises → archived
assert api.delete(f"/exercises/{bench['id']}", headers=A).json() == {"result": "archived"}
assert api.get(f"/exercises/{bench['id']}", headers=A).json()["history"]  # still readable
assert api.delete(f"/exercises/{fly['id']}", headers=A).json() == {"result": "deleted"}  # never used → gone
assert api.delete(f"/main-categories/{chest['id']}", headers=A).json() == {"result": "archived"}
assert all(c["name"] != "Chest" for c in api.get("/main-categories", headers=A).json())
assert len(api.get("/workouts", headers=A).json()) == 2  # workouts untouched

# Removing an exercise from a workout, then deleting a workout
ok(api.delete(f"/workout-exercises/{item2['workout_exercise_id']}", headers=A))
assert api.get(f"/workouts/{w2['id']}", headers=A).json()["exercises"] == []
ok(api.delete(f"/workouts/{w2['id']}", headers=A)); ok(api.get(f"/workouts/{w2['id']}", headers=A), 404)

print("phase 2 test passed")

def okj(r, code=200):
    assert r.status_code == code, f"{r.status_code} {r.text}"
    return r.json()


# Repeat a past workout: same exercises in order, empty sets; archived exercises are skipped; other users get 404
legs = okj(api.post("/main-categories", headers=A, json={"name": "Legs day"}), 201)
squat = okj(api.post("/exercises", headers=A, json={"main_category_id": legs["id"], "name": "Squat"}), 201)
lunge = okj(api.post("/exercises", headers=A, json={"main_category_id": legs["id"], "name": "Lunge"}), 201)
press = okj(api.post("/exercises", headers=A, json={"main_category_id": legs["id"], "name": "Leg press"}), 201)
src = okj(api.post("/workouts", headers=A, json={"performed_on": "2026-12-01"}), 201)
for ex in (squat, lunge, press):
    item = okj(api.post(f"/workouts/{src['id']}/exercises", headers=A, json={"exercise_id": ex["id"]}), 201)
    okj(api.put(f"/workout-exercises/{item['workout_exercise_id']}/sets", headers=A, json={"sets": [{"weight_kg": 100, "reps": 5}]}))
assert api.delete(f"/exercises/{lunge['id']}", headers=A).json() == {"result": "archived"}
copy = okj(api.post("/workouts", headers=A, json={"performed_on": "2026-12-03", "copy_from_workout_id": src["id"]}), 201)
cw = okj(api.get(f"/workouts/{copy['id']}", headers=A))
assert [e["name"] for e in cw["exercises"]] == ["Squat", "Leg press"], cw["exercises"]
assert [e["position"] for e in cw["exercises"]] == [0, 1] and all(e["sets"] == [] for e in cw["exercises"])
assert cw["exercises"][0]["previous"]["performed_on"] == "2026-12-01"
okj(api.post("/workouts", headers=B, json={"performed_on": "2026-12-03", "copy_from_workout_id": src["id"]}), 404)
print("repeat workout test passed")
