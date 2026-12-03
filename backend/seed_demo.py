"""Seed 12 weeks of realistic demo training + body data for one account (dev branch only).

    .venv/bin/python seed_demo.py <email>            add demo data
    .venv/bin/python seed_demo.py <email> --remove   delete everything this script added

Every row it creates is tagged with notes/description = TAG, so --remove only touches demo data.
"""
import datetime as dt
import os
import random
import sys

import psycopg
from dotenv import load_dotenv

load_dotenv()
TAG = "Demo data"
END = dt.date(2026, 12, 1)  # last seeded day (today's real workout is left alone)
WEEKS = 12

# body part -> [(exercise, start kg, end kg, reps)]; 0 kg = bodyweight
PLAN = {
    "push": {"Chest": [("Bench press", 60, 77.5, 8), ("Incline dumbbell press", 22, 28, 10)],
             "Shoulders": [("Overhead press", 35, 45, 8), ("Lateral raise", 8, 12, 12)],
             "Triceps": [("Triceps pushdown", 25, 35, 12)]},
    "pull": {"Back": [("Barbell row", 50, 67.5, 8), ("Lat pulldown", 45, 60, 10)],
             "Biceps": [("Barbell curl", 25, 32.5, 10), ("Hammer curl", 12, 16, 12)],
             "Forearms": [("Wrist curl", 15, 20, 15)]},
    "legs": {"Legs": [("Squat", 70, 97.5, 6), ("Romanian deadlift", 60, 85, 8), ("Leg press", 120, 170, 10)],
             "Glutes": [("Hip thrust", 60, 100, 10)],
             "Calves": [("Standing calf raise", 40, 60, 15)],
             "Abs": [("Cable crunch", 30, 40, 15)]},
}
DAYS = {0: "push", 2: "pull", 4: "legs"}  # Mon / Wed / Fri


def r25(x):
    return round(x / 2.5) * 2.5 if x >= 20 else round(x)


def main(email, remove):
    with psycopg.connect(os.environ["DATABASE_URL"]) as db:
        row = db.execute('select id from neon_auth."user" where email = %s', (email,)).fetchone()
        if not row:
            sys.exit(f"No account for {email}")
        uid = row[0]
        if remove:
            w = db.execute("delete from workouts where user_id = %s and notes = %s", (uid, TAG)).rowcount
            m = db.execute("delete from body_measurements where user_id = %s and notes = %s", (uid, TAG)).rowcount
            e = db.execute("""delete from exercises e where user_id = %s and description = %s
                              and not exists (select 1 from workout_exercises we where we.exercise_id = e.id)""", (uid, TAG)).rowcount
            print(f"removed {w} workouts, {m} measurements, {e} exercises")
            return
        if db.execute("select 1 from workouts where user_id = %s and notes = %s limit 1", (uid, TAG)).fetchone():
            sys.exit("Demo data already there. Run with --remove first.")

        rnd = random.Random(42)
        cats = dict(db.execute("select lower(name), id from main_categories where user_id = %s and archived_at is null", (uid,)).fetchall())
        ex_ids = {}
        for split in PLAN.values():
            for part, exs in split.items():
                for name, *_ in exs:
                    found = db.execute("select id from exercises where user_id = %s and lower(name) = lower(%s) and archived_at is null", (uid, name)).fetchone()
                    ex_ids[name] = found[0] if found else db.execute(
                        "insert into exercises (user_id, main_category_id, name, description) values (%s, %s, %s, %s) returning id",
                        (uid, cats[part.lower()], name, TAG)).fetchone()[0]

        start = END - dt.timedelta(weeks=WEEKS) + dt.timedelta(days=1)
        n_workouts = n_sets = 0
        day = start
        while day <= END:
            split = DAYS.get(day.weekday())
            if split and rnd.random() > 0.12:  # ~1 in 8 sessions skipped, like real life
                progress = (day - start).days / (END - start).days
                t0 = dt.datetime.combine(day, dt.time(18, rnd.randint(0, 30)), dt.timezone.utc)
                wid = db.execute("insert into workouts (user_id, performed_on, started_at, ended_at, notes) values (%s,%s,%s,%s,%s) returning id",
                                 (uid, day, t0, t0 + dt.timedelta(minutes=rnd.randint(55, 80)), TAG)).fetchone()[0]
                pos = 0
                for exs in PLAN[split].values():
                    for name, lo, hi, reps in exs:
                        top = r25(lo + (hi - lo) * progress + rnd.choice([-2.5, 0, 0, 2.5]) * (lo >= 20))
                        weid = db.execute("insert into workout_exercises (user_id, workout_id, exercise_id, position) values (%s,%s,%s,%s) returning id",
                                          (uid, wid, ex_ids[name], pos)).fetchone()[0]
                        pos += 1
                        sets = [("warmup", r25(top * 0.5), reps + 2)] if top >= 40 else []
                        sets += [("working", top, max(1, reps - i + rnd.choice([0, 0, 1]))) for i in range(3)]
                        for n, (kind, kg, rp) in enumerate(sets, 1):
                            db.execute("insert into exercise_sets (workout_exercise_id, set_number, set_type, weight_kg, reps) values (%s,%s,%s,%s,%s)",
                                       (weid, n, kind, kg, rp))
                        n_sets += len(sets)
                n_workouts += 1

            # Daily weigh-in (skips ~1 in 5 days); full measurements every Sunday.
            progress = (day - start).days / (END - start).days
            if rnd.random() > 0.2 or day.weekday() == 6:
                weekly = day.weekday() == 6
                db.execute(
                    """insert into body_measurements (user_id, measured_on, weight_kg, body_fat_pct, waist_cm, chest_cm, arm_cm, notes)
                       values (%s,%s,%s,%s,%s,%s,%s,%s) on conflict (user_id, measured_on) do nothing""",
                    (uid, day, round(98.4 - 3.2 * progress + rnd.uniform(-0.6, 0.6), 1),
                     round(24.5 - 2.6 * progress + rnd.uniform(-0.3, 0.3), 1) if weekly else None,
                     round(99 - 4.5 * progress, 1) if weekly else None,
                     round(108 + 1.5 * progress, 1) if weekly else None,
                     round(37 + 1.2 * progress, 1) if weekly else None, TAG))
            day += dt.timedelta(days=1)
        print(f"added {n_workouts} workouts, {n_sets} sets, {len(ex_ids)} exercises, measurements {start}..{END}")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(sys.argv[1], "--remove" in sys.argv)
