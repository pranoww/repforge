"""Phase 3: exercise progress, personal records and the dashboard summary. Warm-up sets never count."""
import datetime as dt
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query

from auth import current_user_id
from validation import Day
from db import get_db

router = APIRouter()
User = Annotated[UUID, Depends(current_user_id)]
Db = Annotated[object, Depends(get_db)]

# One row per (exercise, workout) with the session's best numbers. e1rm = Epley estimated one-rep max.
SESSIONS = """
select we.exercise_id, e.name as exercise_name, we.id as workout_exercise_id, w.id as workout_id, w.performed_on,
       max(s.weight_kg) as max_weight_kg,
       max(s.reps) as max_reps,
       round(max(s.weight_kg * (1 + s.reps / 30.0)), 1) as e1rm_kg,
       sum(s.weight_kg * s.reps) as volume_kg,
       count(*) as set_count
from workout_exercises we
join workouts w on w.id = we.workout_id
join exercises e on e.id = we.exercise_id
join exercise_sets s on s.workout_exercise_id = we.id and s.set_type <> 'warmup'
where we.user_id = %(user)s and (%(ex)s::bigint is null or we.exercise_id = %(ex)s)
group by we.id, w.id, e.name
"""

# A session sets a record when it beats every EARLIER session of the same exercise (the first session sets none).
RECORDS = f"""
with s as ({SESSIONS}),
r as (
  select s.*,
         max(max_weight_kg) over prev as prev_weight, max(max_reps) over prev as prev_reps,
         max(e1rm_kg) over prev as prev_e1rm, max(volume_kg) over prev as prev_volume
  from s window prev as (partition by exercise_id order by performed_on, workout_id
                         rows between unbounded preceding and 1 preceding)
)
select exercise_id, exercise_name, workout_id, workout_exercise_id, performed_on,
       array_remove(array[
         case when max_weight_kg > prev_weight then 'weight' end,
         case when max_reps > prev_reps then 'reps' end,
         case when e1rm_kg > prev_e1rm then 'e1rm' end,
         case when volume_kg > prev_volume then 'volume' end], null) as kinds,
       max_weight_kg, max_reps, e1rm_kg, volume_kg
from r
where prev_weight is not null
  and (max_weight_kg > prev_weight or max_reps > prev_reps or e1rm_kg > prev_e1rm or volume_kg > prev_volume)
"""


@router.get("/exercises/{ex_id}/progress")
def exercise_progress(
    ex_id: int,
    user: User,
    db: Db,
    from_: Annotated[Day | None, Query(alias="from")] = None,
    to: Day | None = None,
):
    """Per-session series (oldest first, for charts) plus all-time summary and records."""
    if not db.execute("select 1 from exercises where id = %s and user_id = %s", (ex_id, user)).fetchone():
        raise HTTPException(404, "Exercise not found")
    params = {"user": user, "ex": ex_id, "from": from_, "to": to}
    sessions = db.execute(
        f"""select performed_on, workout_id, max_weight_kg, max_reps, e1rm_kg, volume_kg, set_count from ({SESSIONS}) s
            where (%(from)s::date is null or performed_on >= %(from)s) and (%(to)s::date is null or performed_on <= %(to)s)
            order by performed_on, workout_id""",
        params,
    ).fetchall()
    summary = db.execute(
        f"""select count(*) as sessions, max(performed_on) as last_performed_on, max(max_weight_kg) as max_weight_kg,
                   max(max_reps) as max_reps, max(e1rm_kg) as best_e1rm_kg, coalesce(sum(volume_kg), 0) as total_volume_kg
            from ({SESSIONS}) s""",
        params,
    ).fetchone()
    summary["best_set"] = db.execute(
        """select s.weight_kg, s.reps, w.performed_on from exercise_sets s
           join workout_exercises we on we.id = s.workout_exercise_id join workouts w on w.id = we.workout_id
           where we.user_id = %(user)s and we.exercise_id = %(ex)s and s.set_type <> 'warmup'
           order by s.weight_kg * (1 + s.reps / 30.0) desc, s.weight_kg desc limit 1""",
        params,
    ).fetchone()
    records = db.execute(f"{RECORDS} order by performed_on desc, workout_id desc", params).fetchall()
    return {"sessions": sessions, "summary": summary, "records": records}


@router.get("/records")
def recent_records(user: User, db: Db, limit: Annotated[int, Query(ge=1, le=50)] = 10, workout_id: int | None = None):
    """Newest personal records first. Pass workout_id to get only the records set in that workout."""
    return db.execute(
        f"""select * from ({RECORDS}) r where (%(wid)s::bigint is null or workout_id = %(wid)s)
            order by performed_on desc, workout_id desc limit %(limit)s""",
        {"user": user, "ex": None, "wid": workout_id, "limit": limit},
    ).fetchall()


@router.get("/dashboard")
def dashboard(user: User, db: Db, today: Day | None = None):
    """Everything the home screen needs in one call. `today` = the user's local date (server date if omitted)."""
    today = today or dt.date.today()
    week_start = today - dt.timedelta(days=6)
    p = {"user": user, "today": today, "week_start": week_start, "month_ago": today - dt.timedelta(days=30), "ex": None}

    body = db.execute(
        """select p.name, p.fitness_goal, p.height_cm,
                  (select weight_kg from body_measurements where user_id = %(user)s and weight_kg is not null
                    order by measured_on desc limit 1) as current_weight_kg,
                  (select weight_kg from body_measurements where user_id = %(user)s and weight_kg is not null
                    and measured_on <= %(month_ago)s order by measured_on desc limit 1) as weight_30d_ago_kg,
                  (select body_fat_pct from body_measurements where user_id = %(user)s and body_fat_pct is not null
                    order by measured_on desc limit 1) as current_body_fat_pct
           from user_profiles p where p.user_id = %(user)s""",
        p,
    ).fetchone()
    if body is None:
        raise HTTPException(404, "No profile yet")

    totals = db.execute(
        """select (select count(*) from exercises where user_id = %(user)s and archived_at is null) as exercises,
                  (select count(*) from workouts where user_id = %(user)s) as workouts,
                  (select count(*) from workouts where user_id = %(user)s and performed_on between %(week_start)s and %(today)s)
                    as workouts_this_week""",
        p,
    ).fetchone()

    # Consecutive weeks (ending this week) with at least one workout.
    weeks = [r["wk"] for r in db.execute(
        """select distinct (%(today)s - performed_on) / 7 as wk from workouts
           where user_id = %(user)s and performed_on <= %(today)s order by wk""",
        p,
    ).fetchall()]
    streak = 0
    while streak < len(weeks) and weeks[streak] == streak:
        streak += 1

    weekly_sets = db.execute(
        """select mc.id as main_category_id, mc.name, count(s.id) as sets
           from exercise_sets s
           join workout_exercises we on we.id = s.workout_exercise_id
           join workouts w on w.id = we.workout_id
           join exercises e on e.id = we.exercise_id
           join main_categories mc on mc.id = e.main_category_id
           where we.user_id = %(user)s and s.set_type <> 'warmup' and w.performed_on between %(week_start)s and %(today)s
           group by mc.id order by sets desc, mc.name""",
        p,
    ).fetchall()

    recent_workouts = db.execute(
        """select w.id, w.performed_on, w.ended_at,
                  (select count(*) from workout_exercises we where we.workout_id = w.id) as exercise_count,
                  (select count(*) from exercise_sets s join workout_exercises we on we.id = s.workout_exercise_id
                    where we.workout_id = w.id) as set_count
           from workouts w where w.user_id = %(user)s order by w.performed_on desc, w.id desc limit 3""",
        p,
    ).fetchall()

    records = db.execute(f"select * from ({RECORDS}) r order by performed_on desc, workout_id desc limit 5", p).fetchall()
    return {
        "body": body,
        "totals": {**totals, "week_streak": streak},
        "weekly_sets": weekly_sets,
        "recent_workouts": recent_workouts,
        "recent_records": records,
    }


@router.get("/analytics")
def analytics(user: User, db: Db, weeks: Annotated[int, Query(ge=4, le=52)] = 12, today: Day | None = None):
    """Training analysis over the last `weeks` weeks (Monday-start weeks, empty weeks included as zeros)."""
    today = today or dt.date.today()
    first_week = today - dt.timedelta(days=today.weekday()) - dt.timedelta(weeks=weeks - 1)
    p = {"user": user, "ex": None, "start": first_week, "today": today}

    weekly = db.execute(
        """select g.week_start::date as week_start,
                  count(distinct w.id) as workouts,
                  count(s.id) filter (where s.set_type <> 'warmup') as sets,
                  coalesce(sum(s.weight_kg * s.reps) filter (where s.set_type <> 'warmup'), 0) as volume_kg
           from generate_series(%(start)s::date, %(today)s::date, interval '1 week') as g(week_start)
           left join workouts w on w.user_id = %(user)s
                and w.performed_on >= g.week_start and w.performed_on < g.week_start + interval '1 week'
                and w.performed_on <= %(today)s
           left join workout_exercises we on we.workout_id = w.id
           left join exercise_sets s on s.workout_exercise_id = we.id
           group by g.week_start order by g.week_start""",
        p,
    ).fetchall()

    by_body_part = db.execute(
        """select mc.id as main_category_id, mc.name, count(s.id) as sets, sum(s.weight_kg * s.reps) as volume_kg
           from exercise_sets s
           join workout_exercises we on we.id = s.workout_exercise_id
           join workouts w on w.id = we.workout_id
           join exercises e on e.id = we.exercise_id
           join main_categories mc on mc.id = e.main_category_id
           where we.user_id = %(user)s and s.set_type <> 'warmup' and w.performed_on between %(start)s and %(today)s
           group by mc.id order by sets desc, mc.name""",
        p,
    ).fetchall()

    top = db.execute(
        f"""with s as ({SESSIONS}),
            win as (select * from s where performed_on between %(start)s and %(today)s),
            ranked as (select exercise_id, exercise_name, count(*) as sessions from win
                       group by exercise_id, exercise_name order by count(*) desc, exercise_name limit 5)
            select r.exercise_id, r.exercise_name as name, r.sessions,
                   json_agg(json_build_object('performed_on', win.performed_on, 'e1rm_kg', win.e1rm_kg)
                            order by win.performed_on, win.workout_id) as series
            from ranked r join win on win.exercise_id = r.exercise_id
            group by r.exercise_id, r.exercise_name, r.sessions order by r.sessions desc, r.exercise_name""",
        p,
    ).fetchall()
    for t in top:
        first, last = t["series"][0]["e1rm_kg"], t["series"][-1]["e1rm_kg"]
        t["first_e1rm_kg"], t["last_e1rm_kg"] = first, last
        t["change_pct"] = round((last - first) / first * 100, 1) if first else None

    return {"weeks": weeks, "from": first_week, "to": today, "weekly": weekly, "by_body_part": by_body_part, "top_exercises": top}


@router.get("/main-categories/{mc_id}/progress")
def body_part_progress(mc_id: int, user: User, db: Db, weeks: Annotated[int, Query(ge=4, le=52)] = 12, today: Day | None = None):
    """One body part's training over the last `weeks` weeks: weekly trend, each exercise's e1RM series, recent sessions."""
    mc = db.execute("select id, name from main_categories where id = %s and user_id = %s", (mc_id, user)).fetchone()
    if mc is None:
        raise HTTPException(404, "Body part not found")
    today = today or dt.date.today()
    start = today - dt.timedelta(days=today.weekday()) - dt.timedelta(weeks=weeks - 1)
    p = {"user": user, "ex": None, "mc": mc_id, "start": start, "today": today}

    weekly = db.execute(
        """select g.week_start::date as week_start,
                  count(s.id) as sets, coalesce(sum(s.weight_kg * s.reps), 0) as volume_kg
           from generate_series(%(start)s::date, %(today)s::date, interval '1 week') as g(week_start)
           left join (exercise_sets s
                      join workout_exercises we on we.id = s.workout_exercise_id and s.set_type <> 'warmup'
                      join exercises e on e.id = we.exercise_id and e.main_category_id = %(mc)s
                      join workouts w on w.id = we.workout_id and w.performed_on <= %(today)s)
             on we.user_id = %(user)s and w.performed_on >= g.week_start and w.performed_on < g.week_start + interval '1 week'
           group by g.week_start order by g.week_start""",
        p,
    ).fetchall()

    exercises = db.execute(
        f"""with s as ({SESSIONS})
            select e.id as exercise_id, e.name, count(s.workout_id) as sessions, max(s.performed_on) as last_performed_on,
                   max(s.e1rm_kg) as best_e1rm_kg,
                   coalesce(json_agg(json_build_object('performed_on', s.performed_on, 'e1rm_kg', s.e1rm_kg)
                                     order by s.performed_on, s.workout_id)
                            filter (where s.performed_on between %(start)s and %(today)s), '[]') as series
            from exercises e left join s on s.exercise_id = e.id
            where e.user_id = %(user)s and e.main_category_id = %(mc)s and e.archived_at is null
            group by e.id order by max(s.performed_on) desc nulls last, e.name""",
        p,
    ).fetchall()

    recent = db.execute(
        f"""select s.workout_id, s.performed_on, s.exercise_id, s.exercise_name, s.set_count, s.max_weight_kg, s.e1rm_kg
            from ({SESSIONS}) s join exercises e on e.id = s.exercise_id
            where e.main_category_id = %(mc)s order by s.performed_on desc, s.workout_id desc limit 10""",
        p,
    ).fetchall()

    return {"body_part": mc, "from": start, "to": today, "weekly": weekly, "exercises": exercises, "recent": recent,
            "totals": {"sets": sum(w["sets"] for w in weekly), "volume_kg": sum(w["volume_kg"] for w in weekly)}}
