"""Workout split: GET/PUT /split, starting a workout from a split day, and split_day_id on workouts.
Run from backend/:  NEON_AUTH_BASE_URL=... .venv/bin/python tests/split_test.py
"""
from util import api, h, new_user_token

a, b = new_user_token("spa"), new_user_token("spb")
A, B = h(a), h(b)


def ok(r, code=200):
    assert r.status_code == code, f"{r.status_code} {r.text}"
    return r.json()


ok(api.put("/profile", headers=A, json={"name": "A", "height_cm": 175, "fitness_goal": "muscle_gain", "weight_kg": 75}))
ok(api.put("/profile", headers=B, json={"name": "B", "height_cm": 170, "fitness_goal": "weight_loss", "weight_kg": 70}))
parts = {c["name"]: c["id"] for c in ok(api.get("/main-categories", headers=A))}
ex = lambda part, name: ok(api.post("/exercises", headers=A, json={"main_category_id": parts[part], "name": name}), 201)["id"]  # noqa: E731
bench, ohp, dips, row, curl, squat = ex("Chest", "Bench"), ex("Shoulders", "OHP"), ex("Triceps", "Dips"), ex("Back", "Row"), ex("Biceps", "Curl"), ex("Legs", "Squat")

# No split yet
assert ok(api.get("/split", headers=A)) is None

# Create with temporary ids; duplicates are dropped, order kept
plan = {"preset": "ppl", "days": [
    {"id": "push-1", "name": " Push ", "body_part_ids": [parts["Chest"], parts["Shoulders"]], "exercise_ids": [ohp, bench, dips, bench]},
    {"id": "pull-2", "name": "Pull", "body_part_ids": [parts["Back"]], "exercise_ids": [row, curl]},
    {"id": "day-new-x", "name": "Legs", "body_part_ids": [], "exercise_ids": []},
]}
s = ok(api.put("/split", headers=A, json=plan))
assert s["preset"] == "ppl" and [d["name"] for d in s["days"]] == ["Push", "Pull", "Legs"], s
push, pull, legs = s["days"]
assert isinstance(push["id"], int) and push["exercise_ids"] == [ohp, bench, dips], push
assert sorted(push["body_part_ids"]) == sorted([parts["Chest"], parts["Shoulders"]]) and legs["exercise_ids"] == []
assert ok(api.get("/split", headers=A)) == s

# Validation: user-readable 422s
for bad, msg in [
    ({"preset": "ppl", "days": []}, "at least one day"),
    ({"preset": "ppl", "days": [{"name": "  "}]}, "needs a name"),
    ({"preset": "ppl", "days": [{"name": "X", "exercise_ids": [999999999]}]}, "no longer exist"),
]:
    r = api.put("/split", headers=A, json=bad)
    assert r.status_code == 422 and msg in r.json()["detail"], r.text
ok(api.put("/split", headers=A, json={"preset": "nope", "days": [{"name": "X"}]}), 422)

# Isolation: B can't see A's split, use A's exercises or body parts, or start A's day
assert ok(api.get("/split", headers=B)) is None
assert "no longer exist" in api.put("/split", headers=B, json={"preset": "custom", "days": [{"name": "X", "exercise_ids": [bench]}]}).json()["detail"]
assert "no longer exist" in api.put("/split", headers=B, json={"preset": "custom", "days": [{"name": "X", "body_part_ids": [parts["Chest"]]}]}).json()["detail"]
ok(api.post("/workouts", headers=B, json={"performed_on": "2026-12-01", "split_day_id": push["id"]}), 404)

# Start from a split day: the day's exercises in order, empty sets, split_day_id set
w = ok(api.post("/workouts", headers=A, json={"performed_on": "2026-12-01", "split_day_id": push["id"]}), 201)
full = ok(api.get(f"/workouts/{w['id']}", headers=A))
assert full["split_day_id"] == push["id"] and [e["name"] for e in full["exercises"]] == ["OHP", "Bench", "Dips"], full
assert all(e["sets"] == [] and e["previous"] is None for e in full["exercises"])
assert ok(api.get("/workouts", headers=A))[0]["split_day_id"] == push["id"]

# An unfinished workout on that date is returned instead of a duplicate
assert ok(api.post("/workouts", headers=A, json={"performed_on": "2026-12-01", "split_day_id": pull["id"]}), 201)["id"] == w["id"]
assert ok(api.post("/workouts", headers=A, json={"performed_on": "2026-12-01"}), 201)["id"] == w["id"]
again = ok(api.get(f"/workouts/{w['id']}", headers=A))  # It had exercises: plans are never mixed
assert again["split_day_id"] == push["id"] and [e["name"] for e in again["exercises"]] == ["OHP", "Bench", "Dips"], again

# An open but empty workout on that date gets the requested day's plan (#13), then a second tap changes nothing
e = ok(api.post("/workouts", headers=A, json={"performed_on": "2026-11-30"}), 201)
assert ok(api.post("/workouts", headers=A, json={"performed_on": "2026-11-30", "split_day_id": pull["id"]}), 201) == e
assert ok(api.post("/workouts", headers=A, json={"performed_on": "2026-11-30", "split_day_id": pull["id"]}), 201) == e
got = ok(api.get(f"/workouts/{e['id']}", headers=A))
assert got["split_day_id"] == pull["id"] and [x["name"] for x in got["exercises"]] == ["Row", "Curl"], got
ok(api.delete(f"/workouts/{e['id']}", headers=A))

# Log a set, finish; next time the same day carries "previous"
item = full["exercises"][1]
ok(api.put(f"/workout-exercises/{item['workout_exercise_id']}/sets", headers=A, json={"sets": [{"weight_kg": 80, "reps": 5}]}))
ok(api.patch(f"/workouts/{w['id']}", headers=A, json={"finished": True}))
w2 = ok(api.post("/workouts", headers=A, json={"performed_on": "2026-12-04", "split_day_id": push["id"]}), 201)
assert w2["id"] != w["id"]
bench_item = next(e for e in ok(api.get(f"/workouts/{w2['id']}", headers=A))["exercises"] if e["name"] == "Bench")
assert bench_item["previous"]["performed_on"] == "2026-12-01" and bench_item["previous"]["sets"][0]["weight_kg"] == 80

# A copy keeps the source's split day
ok(api.patch(f"/workouts/{w2['id']}", headers=A, json={"finished": True}))
w3 = ok(api.post("/workouts", headers=A, json={"performed_on": "2026-12-05", "copy_from_workout_id": w["id"]}), 201)
assert ok(api.get(f"/workouts/{w3['id']}", headers=A))["split_day_id"] == push["id"]
ok(api.delete(f"/workouts/{w3['id']}", headers=A))

# Replace: keep Push by id (renamed, reordered), drop Pull and Legs, add a new day. Workouts keep their link.
s2 = ok(api.put("/split", headers=A, json={"preset": "custom", "days": [
    {"id": "tmp-1", "name": "Legs", "body_part_ids": [parts["Legs"]], "exercise_ids": [squat]},
    {"id": str(push["id"]), "name": "Push A", "body_part_ids": [parts["Chest"]], "exercise_ids": [bench, ohp]},
]}))
assert [d["name"] for d in s2["days"]] == ["Legs", "Push A"] and s2["days"][1]["id"] == push["id"], s2
assert s2["days"][1]["exercise_ids"] == [bench, ohp] and s2["days"][1]["body_part_ids"] == [parts["Chest"]]
assert ok(api.get(f"/workouts/{w['id']}", headers=A))["split_day_id"] == push["id"]

# Pull was removed: its workouts would keep existing with split_day_id cleared; starting it is a 404
ok(api.post("/workouts", headers=A, json={"performed_on": "2026-12-06", "split_day_id": pull["id"]}), 404)

# Archived exercises are left out of GET and skipped when starting the day
assert ok(api.delete(f"/exercises/{bench}", headers=A)) == {"result": "archived"}  # has history
assert ok(api.get("/split", headers=A))["days"][1]["exercise_ids"] == [ohp]
w4 = ok(api.post("/workouts", headers=A, json={"performed_on": "2026-12-07", "split_day_id": push["id"]}), 201)
assert [e["name"] for e in ok(api.get(f"/workouts/{w4['id']}", headers=A))["exercises"]] == ["OHP"]

# An unused exercise that is hard-deleted disappears from the split
assert ok(api.delete(f"/exercises/{squat}", headers=A)) == {"result": "deleted"}
assert ok(api.get("/split", headers=A))["days"][0]["exercise_ids"] == []

print("split test passed")
