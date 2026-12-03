"""Phase 3 end-to-end: body measurements, exercise progress, personal records, dashboard, isolation.
Run from backend/:  NEON_AUTH_BASE_URL=... .venv/bin/python tests/phase3_test.py
"""
from util import api, h, new_user_token

A, B = h(new_user_token("p3a")), h(new_user_token("p3b"))


def ok(r, code=200):
    assert r.status_code == code, f"{r.status_code} {r.text}"
    return r.json()


ok(api.put("/profile", headers=A, json={"name": "A", "height_cm": 175, "fitness_goal": "weight_loss", "weight_kg": 90, "today": "2026-11-01"}))

# Body measurements: upsert per day, 7-day average, validation, delete
ok(api.put("/measurements", headers=A, json={"measured_on": "2026-11-28", "weight_kg": 88}))
ok(api.put("/measurements", headers=A, json={"measured_on": "2026-11-30", "weight_kg": 86, "waist_cm": 90}))
m = ok(api.put("/measurements", headers=A, json={"measured_on": "2026-12-02", "weight_kg": 87, "body_fat_pct": 22.5}))
assert m["weight_avg_7d"] == 87.0, m  # (88 + 86 + 87) / 3
ok(api.put("/measurements", headers=A, json={"measured_on": "2026-12-02"}), 422)  # nothing to save
ok(api.put("/measurements", headers=A, json={"measured_on": "2026-12-02", "body_fat_pct": 120}), 422)
again = ok(api.put("/measurements", headers=A, json={"measured_on": "2026-12-02", "weight_kg": 86.5, "body_fat_pct": 22.5}))
assert again["id"] == m["id"]  # same day → replaced, not duplicated
rows = ok(api.get("/measurements?from=2026-11-29", headers=A))
assert [r["measured_on"] for r in rows] == ["2026-11-30", "2026-12-02"]
assert rows[0]["weight_avg_7d"] == 87.0, rows  # average still sees 11-28, which is before `from`

# Workouts for one exercise: session 1 baseline, session 2 beats weight, session 3 beats only reps
chest = next(c for c in ok(api.get("/main-categories", headers=A)) if c["name"] == "Chest")
bench = ok(api.post("/exercises", headers=A, json={"main_category_id": chest["id"], "name": "Bench"}), 201)


def log(day, sets):
    w = ok(api.post("/workouts", headers=A, json={"performed_on": day}), 201)
    we = ok(api.post(f"/workouts/{w['id']}/exercises", headers=A, json={"exercise_id": bench["id"]}), 201)
    ok(api.put(f"/workout-exercises/{we['workout_exercise_id']}/sets", headers=A, json={"sets": sets}))
    return w["id"]


w1 = log("2026-11-20", [{"weight_kg": 60, "reps": 10}, {"weight_kg": 100, "reps": 1, "set_type": "warmup"}])
w2 = log("2026-11-27", [{"weight_kg": 65, "reps": 8}])
w3 = log("2026-12-01", [{"weight_kg": 60, "reps": 12}])

prog = ok(api.get(f"/exercises/{bench['id']}/progress", headers=A))
assert [s["performed_on"] for s in prog["sessions"]] == ["2026-11-20", "2026-11-27", "2026-12-01"]
assert prog["sessions"][0]["max_weight_kg"] == 60, "warm-up 100kg must not count"
assert prog["summary"]["max_weight_kg"] == 65 and prog["summary"]["sessions"] == 3
assert prog["summary"]["total_volume_kg"] == 600 + 520 + 720
assert (prog["summary"]["best_set"]["weight_kg"], prog["summary"]["best_set"]["reps"]) == (60, 12)  # e1rm 84 beats 65x8 (82.3)
recs = {r["workout_id"]: r["kinds"] for r in prog["records"]}
assert w1 not in recs, "first session sets no record"
assert set(recs[w2]) == {"weight", "e1rm"}, recs  # 65>60; e1rm 82.3>80; reps 8<10; volume 520<600
assert set(recs[w3]) == {"reps", "e1rm", "volume"}, recs  # 12>10; 84>82.3; 720>600
assert [r["workout_id"] for r in ok(api.get(f"/records?workout_id={w3}", headers=A))] == [w3]

# Dashboard
d = ok(api.get("/dashboard?today=2026-12-02", headers=A))
assert d["body"]["current_weight_kg"] == 86.5 and d["body"]["weight_30d_ago_kg"] == 90 and d["body"]["current_body_fat_pct"] == 22.5, d["body"]
assert d["totals"]["workouts"] == 3 and d["totals"]["workouts_this_week"] == 2 and d["totals"]["week_streak"] == 2, d["totals"]  # 7-day windows back from today: {0, 1}
assert d["weekly_sets"] == [{"main_category_id": chest["id"], "name": "Chest", "sets": 2}], d["weekly_sets"]
assert [w["id"] for w in d["recent_workouts"]] == [w3, w2, w1] and d["recent_records"][0]["workout_id"] == w3

# Isolation
ok(api.get(f"/exercises/{bench['id']}/progress", headers=B), 404)
assert ok(api.get("/measurements", headers=B)) == [] and ok(api.get("/records", headers=B)) == []
ok(api.delete(f"/measurements/{m['id']}", headers=B), 404)
ok(api.get("/dashboard", headers=B), 404)  # no profile yet
ok(api.delete(f"/measurements/{m['id']}", headers=A))

print("phase 3 test passed")

# Analytics (re-uses A's three Bench workouts: Nov 20, Nov 27, Dec 1; today = Wed Dec 2)
an = ok(api.get("/analytics?weeks=4&today=2026-12-02", headers=A))
assert [w["week_start"] for w in an["weekly"]] == ["2026-11-09", "2026-11-16", "2026-11-23", "2026-11-30"], an["weekly"]
assert [w["workouts"] for w in an["weekly"]] == [0, 1, 1, 1] and an["weekly"][1]["sets"] == 1  # warm-up excluded
assert an["by_body_part"][0]["name"] == "Chest" and an["by_body_part"][0]["sets"] == 3
top = an["top_exercises"][0]
assert top["name"] == "Bench" and top["sessions"] == 3 and len(top["series"]) == 3
assert top["first_e1rm_kg"] == 80 and top["last_e1rm_kg"] == 84 and top["change_pct"] == 5.0, top
assert ok(api.get("/analytics", headers=B))["top_exercises"] == []
print("analytics test passed")

# Body-part progress (Chest = Bench's three sessions)
bp = ok(api.get(f"/main-categories/{chest['id']}/progress?weeks=4&today=2026-12-02", headers=A))
assert bp["body_part"]["name"] == "Chest" and len(bp["weekly"]) == 4
assert [w["sets"] for w in bp["weekly"]] == [0, 1, 1, 1] and bp["totals"]["sets"] == 3, bp["weekly"]
assert bp["exercises"][0]["name"] == "Bench" and len(bp["exercises"][0]["series"]) == 3 and bp["exercises"][0]["best_e1rm_kg"] == 84
assert len(bp["recent"]) == 3 and bp["recent"][0]["performed_on"] == "2026-12-01"
back = next(c for c in ok(api.get("/main-categories", headers=A)) if c["name"] == "Back")
empty = ok(api.get(f"/main-categories/{back['id']}/progress", headers=A))
assert empty["totals"]["sets"] == 0 and empty["recent"] == []
assert api.get(f"/main-categories/{chest['id']}/progress", headers=B).status_code == 404
print("body part progress test passed")
