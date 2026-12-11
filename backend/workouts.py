"""Phase 2 endpoints: body parts, exercises, workouts and sets. Every query is scoped to the verified user."""
from decimal import Decimal
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query
from psycopg import errors, sql
from pydantic import BaseModel, Field

from auth import User
from validation import Day, Num
from db import Db, found

router = APIRouter()

Name = Annotated[str, Field(min_length=1, max_length=80)]


def update_row(db, table, row_id, user, changes):
    """UPDATE only the given columns (names come from our Pydantic models, never from the client)."""
    if not changes:
        return
    sets = sql.SQL(", ").join(sql.SQL("{} = {}").format(sql.Identifier(k), sql.Placeholder(k)) for k in changes)
    query = sql.SQL("update {} set {}, updated_at = now() where id = %(id)s and user_id = %(user)s and archived_at is null").format(
        sql.Identifier(table), sets
    )
    try:
        cur = db.execute(query, {**changes, "id": row_id, "user": user})
    except errors.UniqueViolation:
        raise HTTPException(409, "That name is already used.")
    found(cur.rowcount or None)


# ---------- Body parts (main_categories) ----------

class BodyPartIn(BaseModel):
    name: Annotated[str, Field(min_length=1, max_length=60)]
    description: str | None = Field(default=None, max_length=500)


class BodyPartPatch(BaseModel):
    name: Annotated[str, Field(min_length=1, max_length=60)] | None = None
    description: str | None = Field(default=None, max_length=500)
    sort_order: int | None = Field(default=None, ge=0, le=10000)


@router.get("/main-categories")
def list_body_parts(user: User, db: Db):
    return db.execute(
        """select mc.id, mc.name, mc.description, mc.sort_order,
                  count(e.id) filter (where e.archived_at is null) as exercise_count
           from main_categories mc
           left join exercises e on e.main_category_id = mc.id and e.user_id = mc.user_id
           where mc.user_id = %s and mc.archived_at is null
           group by mc.id order by mc.sort_order, mc.name""",
        (user,),
    ).fetchall()


@router.get("/main-categories/{cat_id}")
def get_body_part(cat_id: int, user: User, db: Db):
    cat = found(
        db.execute(
            "select id, name, description from main_categories where id = %s and user_id = %s and archived_at is null",
            (cat_id, user),
        ).fetchone()
    )
    cat["exercises"] = db.execute(
        """select e.id, e.name, e.description,
                  count(distinct we.workout_id) as session_count, max(w.performed_on) as last_performed_on
           from exercises e
           left join workout_exercises we on we.exercise_id = e.id and we.user_id = e.user_id
           left join workouts w on w.id = we.workout_id
           where e.user_id = %s and e.main_category_id = %s and e.archived_at is null
           group by e.id order by e.name""",
        (user, cat_id),
    ).fetchall()
    return cat


@router.post("/main-categories", status_code=201)
def create_body_part(body: BodyPartIn, user: User, db: Db):
    try:
        return db.execute(
            """insert into main_categories (user_id, name, description, sort_order)
               values (%s, %s, %s, (select coalesce(max(sort_order), -1) + 1 from main_categories where user_id = %s))
               returning id, name, description, sort_order""",
            (user, body.name.strip(), body.description, user),
        ).fetchone()
    except errors.UniqueViolation:
        raise HTTPException(409, "You already have a body part with that name.")


@router.patch("/main-categories/{cat_id}")
def update_body_part(cat_id: int, body: BodyPartPatch, user: User, db: Db):
    changes = body.model_dump(exclude_unset=True)
    if changes.get("name") is None:
        changes.pop("name", None)  # name can't be cleared
    else:
        changes["name"] = changes["name"].strip()
    update_row(db, "main_categories", cat_id, user, changes)
    return get_body_part(cat_id, user, db)


@router.delete("/main-categories/{cat_id}")
def delete_body_part(cat_id: int, user: User, db: Db):
    found(db.execute("select 1 from main_categories where id = %s and user_id = %s and archived_at is null", (cat_id, user)).fetchone())
    has_exercises = db.execute("select 1 from exercises where main_category_id = %s and user_id = %s limit 1", (cat_id, user)).fetchone()
    if has_exercises:  # keep history: archive the body part and its exercises
        db.execute(
            "update exercises set archived_at = now() where main_category_id = %s and user_id = %s and archived_at is null",
            (cat_id, user),
        )
        db.execute("update main_categories set archived_at = now() where id = %s and user_id = %s", (cat_id, user))
        return {"result": "archived"}
    db.execute("delete from main_categories where id = %s and user_id = %s", (cat_id, user))
    return {"result": "deleted"}


# ---------- Exercises ----------

class ExerciseIn(BaseModel):
    main_category_id: int
    name: Name
    description: str | None = Field(default=None, max_length=500)


class ExercisePatch(BaseModel):
    main_category_id: int | None = None
    name: Name | None = None
    description: str | None = Field(default=None, max_length=500)


def active_body_part(db, cat_id, user):
    found(
        db.execute("select 1 from main_categories where id = %s and user_id = %s and archived_at is null", (cat_id, user)).fetchone(),
        "Body part not found",
    )


SETS_JSON = """coalesce((select json_agg(json_build_object('set_number', s.set_number, 'set_type', s.set_type,
                 'weight_kg', s.weight_kg, 'reps', s.reps) order by s.set_number)
               from exercise_sets s where s.workout_exercise_id = we.id), '[]'::json)"""


@router.get("/exercises")
def list_exercises(user: User, db: Db):
    """All active exercises with their body part, most recently used first (for the one-tap picker)."""
    return db.execute(
        """select e.id, e.name, mc.id as main_category_id, mc.name as main_category_name,
                  max(w.performed_on) as last_performed_on
           from exercises e
           join main_categories mc on mc.id = e.main_category_id and mc.archived_at is null
           left join workout_exercises we on we.exercise_id = e.id and we.user_id = e.user_id
           left join workouts w on w.id = we.workout_id
           where e.user_id = %s and e.archived_at is null
           group by e.id, mc.id
           order by max(w.performed_on) desc nulls last, mc.sort_order, e.name""",
        (user,),
    ).fetchall()


@router.get("/exercises/{ex_id}")
def get_exercise(ex_id: int, user: User, db: Db):
    ex = found(
        db.execute(
            """select e.id, e.name, e.description, e.archived_at,
                      json_build_object('id', mc.id, 'name', mc.name) as main_category
               from exercises e join main_categories mc on mc.id = e.main_category_id
               where e.id = %s and e.user_id = %s""",
            (ex_id, user),
        ).fetchone()
    )
    ex["history"] = db.execute(
        f"""select w.id as workout_id, w.performed_on, {SETS_JSON} as sets
            from workout_exercises we join workouts w on w.id = we.workout_id
            where we.exercise_id = %s and we.user_id = %s
            order by w.performed_on desc, w.id desc limit 20""",
        (ex_id, user),
    ).fetchall()
    return ex


@router.post("/exercises", status_code=201)
def create_exercise(body: ExerciseIn, user: User, db: Db):
    active_body_part(db, body.main_category_id, user)
    try:
        return db.execute(
            """insert into exercises (user_id, main_category_id, name, description) values (%s, %s, %s, %s)
               returning id, main_category_id, name, description""",
            (user, body.main_category_id, body.name.strip(), body.description),
        ).fetchone()
    except errors.UniqueViolation:
        raise HTTPException(409, "This body part already has an exercise with that name.")


@router.patch("/exercises/{ex_id}")
def update_exercise(ex_id: int, body: ExercisePatch, user: User, db: Db):
    changes = {k: v for k, v in body.model_dump(exclude_unset=True).items() if not (k in ("name", "main_category_id") and v is None)}
    if "name" in changes:
        changes["name"] = changes["name"].strip()
    if "main_category_id" in changes:
        active_body_part(db, changes["main_category_id"], user)
    update_row(db, "exercises", ex_id, user, changes)
    return get_exercise(ex_id, user, db)


@router.delete("/exercises/{ex_id}")
def delete_exercise(ex_id: int, user: User, db: Db):
    found(db.execute("select 1 from exercises where id = %s and user_id = %s and archived_at is null", (ex_id, user)).fetchone())
    if db.execute("select 1 from workout_exercises where exercise_id = %s and user_id = %s limit 1", (ex_id, user)).fetchone():
        db.execute("update exercises set archived_at = now() where id = %s and user_id = %s", (ex_id, user))
        return {"result": "archived"}
    db.execute("delete from exercises where id = %s and user_id = %s", (ex_id, user))
    return {"result": "deleted"}


# ---------- Workouts ----------

class WorkoutIn(BaseModel):
    performed_on: Day
    copy_from_workout_id: int | None = None  # start with the same exercises (in order) as one of your past workouts
    split_day_id: int | None = None  # start with that split day's exercises (in the day's order)


class WorkoutPatch(BaseModel):
    performed_on: Day | None = None
    notes: str | None = Field(default=None, max_length=2000)
    finished: bool | None = None


class AddExercise(BaseModel):
    exercise_id: int


class SetIn(BaseModel):
    set_type: Literal["warmup", "working", "drop", "failure"] = "working"
    weight_kg: Num(2, ge=0, le=Decimal("9999.99"))
    reps: int = Field(gt=0, le=1000)


class SetsIn(BaseModel):
    sets: list[SetIn] = Field(max_length=50)


def workout_exercise_items(db, user, workout, we_id=None):
    """Exercises in a workout, each with its sets and the previous time it was done (for pre-fill)."""
    return db.execute(
        f"""select we.id as workout_exercise_id, we.exercise_id, e.name, mc.name as main_category_name, we.position,
                   {SETS_JSON} as sets,
                   (select json_build_object('performed_on', pw.performed_on, 'sets',
                       coalesce((select json_agg(json_build_object('set_number', s.set_number, 'set_type', s.set_type,
                                   'weight_kg', s.weight_kg, 'reps', s.reps) order by s.set_number)
                                 from exercise_sets s where s.workout_exercise_id = pwe.id), '[]'::json))
                    from workout_exercises pwe join workouts pw on pw.id = pwe.workout_id
                    where pwe.exercise_id = we.exercise_id and pwe.user_id = we.user_id
                      and (pw.performed_on, pw.id) < (%(on)s, %(wid)s)
                      and exists (select 1 from exercise_sets s where s.workout_exercise_id = pwe.id)
                    order by pw.performed_on desc, pw.id desc limit 1) as previous
            from workout_exercises we
            join exercises e on e.id = we.exercise_id
            join main_categories mc on mc.id = e.main_category_id
            where we.workout_id = %(wid)s and we.user_id = %(user)s and (%(we)s::bigint is null or we.id = %(we)s)
            order by we.position, we.id""",
        {"on": workout["performed_on"], "wid": workout["id"], "user": user, "we": we_id},
    ).fetchall()


def own_workout(db, workout_id, user):
    return found(
        db.execute(
            "select id, performed_on, started_at, ended_at, notes, split_day_id from workouts where id = %s and user_id = %s", (workout_id, user)
        ).fetchone(),
        "Workout not found",
    )


@router.get("/workouts")
def list_workouts(
    user: User,
    db: Db,
    from_: Annotated[Day | None, Query(alias="from")] = None,
    to: Day | None = None,
    main_category_id: int | None = None,
    q: Annotated[str | None, Query(max_length=100)] = None,
):
    # shortcut: newest 100 only, no paging; add a cursor (performed_on, id) when history pages get long.
    return db.execute(
        """select w.id, w.performed_on, w.started_at, w.ended_at, w.notes, w.split_day_id,
                  coalesce((select json_agg(json_build_object(
                      'name', e.name, 'main_category_name', mc.name,
                      'set_count', (select count(*) from exercise_sets s where s.workout_exercise_id = we.id),
                      'best_set', (select json_build_object('weight_kg', s.weight_kg, 'reps', s.reps) from exercise_sets s
                                   where s.workout_exercise_id = we.id and s.set_type <> 'warmup'
                                   order by s.weight_kg desc, s.reps desc limit 1)
                    ) order by we.position, we.id)
                    from workout_exercises we join exercises e on e.id = we.exercise_id
                    join main_categories mc on mc.id = e.main_category_id
                    where we.workout_id = w.id), '[]'::json) as exercises
           from workouts w
           where w.user_id = %(user)s
             and (%(from)s::date is null or w.performed_on >= %(from)s)
             and (%(to)s::date is null or w.performed_on <= %(to)s)
             and (%(mc)s::bigint is null or exists (
                   select 1 from workout_exercises we join exercises e on e.id = we.exercise_id
                   where we.workout_id = w.id and e.main_category_id = %(mc)s))
             and (%(q)s::text is null or w.notes ilike %(like)s or exists (
                   select 1 from workout_exercises we join exercises e on e.id = we.exercise_id
                   join main_categories mc on mc.id = e.main_category_id
                   where we.workout_id = w.id and (e.name ilike %(like)s or mc.name ilike %(like)s)))
           order by w.performed_on desc, w.id desc limit 100""",
        {"user": user, "from": from_, "to": to, "mc": main_category_id, "q": q or None, "like": f"%{q}%" if q else None},
    ).fetchall()


@router.post("/workouts", status_code=201)
def start_workout(body: WorkoutIn, user: User, db: Db):
    """Start a workout: empty, from a split day, or as a copy of a past workout. An unfinished workout on the same
    date is returned instead, so a double tap or a second device never creates a duplicate."""
    split_day_id = body.split_day_id
    if split_day_id is not None:
        found(db.execute("select 1 from split_days where id = %s and user_id = %s", (split_day_id, user)).fetchone(), "Split day not found")
    if body.copy_from_workout_id is not None:
        source = own_workout(db, body.copy_from_workout_id, user)
        if split_day_id is None:
            split_day_id = source["split_day_id"]
    # One start per user and date at a time (released at commit): a double tap or a second device waits here,
    # then finds the workout the first one created, so no duplicate and the plan is added only once.
    db.execute("select pg_advisory_xact_lock(hashtextextended(%s, 0))", (f"start_workout:{user}:{body.performed_on}",))
    open_ = db.execute(
        "select id from workouts where user_id = %s and performed_on = %s and ended_at is null order by id desc limit 1",
        (user, body.performed_on),
    ).fetchone()
    if open_:
        has_plan = body.split_day_id is not None or body.copy_from_workout_id is not None
        if not has_plan or db.execute(
            "select 1 from workout_exercises where workout_id = %s and user_id = %s limit 1", (open_["id"], user)
        ).fetchone():
            return open_  # Nothing to add, or it already has exercises: never mix two plans.
        # Still empty: give it the requested plan below, as if it had just been created.
        if split_day_id is not None:
            db.execute(
                "update workouts set split_day_id = %s, updated_at = now() where id = %s and user_id = %s",
                (split_day_id, open_["id"], user),
            )
        new = open_
    else:
        new = db.execute(
            "insert into workouts (user_id, performed_on, started_at, split_day_id) values (%s, %s, now(), %s) returning id",
            (user, body.performed_on, split_day_id),
        ).fetchone()
    if body.split_day_id is not None:
        # The day's exercises in the day's order; sets start empty (the UI pre-fills from "previous"). Archived ones are skipped.
        db.execute(
            """insert into workout_exercises (user_id, workout_id, exercise_id, position)
               select %(user)s, %(new)s, x.exercise_id, row_number() over (order by x.position) - 1
               from split_day_exercises x join exercises e on e.id = x.exercise_id and e.archived_at is null
               where x.split_day_id = %(day)s and x.user_id = %(user)s""",
            {"user": user, "new": new["id"], "day": body.split_day_id},
        )
    elif body.copy_from_workout_id is not None:
        # Same exercises in the same order; sets start empty (the UI pre-fills from "previous"). Archived exercises are skipped.
        db.execute(
            """insert into workout_exercises (user_id, workout_id, exercise_id, position)
               select %(user)s, %(new)s, we.exercise_id, row_number() over (order by we.position, we.id) - 1
               from workout_exercises we join exercises e on e.id = we.exercise_id and e.archived_at is null
               where we.workout_id = %(src)s and we.user_id = %(user)s""",
            {"user": user, "new": new["id"], "src": body.copy_from_workout_id},
        )
    return new


@router.get("/workouts/{workout_id}")
def get_workout(workout_id: int, user: User, db: Db):
    workout = own_workout(db, workout_id, user)
    workout["exercises"] = workout_exercise_items(db, user, workout)
    return workout


@router.patch("/workouts/{workout_id}")
def update_workout(workout_id: int, body: WorkoutPatch, user: User, db: Db):
    own_workout(db, workout_id, user)
    changes = body.model_dump(exclude_unset=True)
    if changes.pop("finished", None):
        db.execute("update workouts set ended_at = coalesce(ended_at, now()) where id = %s and user_id = %s", (workout_id, user))
    if changes.get("performed_on", 0) is None:
        changes.pop("performed_on")
    if changes:
        sets = sql.SQL(", ").join(sql.SQL("{} = {}").format(sql.Identifier(k), sql.Placeholder(k)) for k in changes)
        db.execute(
            sql.SQL("update workouts set {}, updated_at = now() where id = %(id)s and user_id = %(user)s").format(sets),
            {**changes, "id": workout_id, "user": user},
        )
    return get_workout(workout_id, user, db)


@router.delete("/workouts/{workout_id}")
def delete_workout(workout_id: int, user: User, db: Db):
    own_workout(db, workout_id, user)
    db.execute("delete from workouts where id = %s and user_id = %s", (workout_id, user))
    return {"result": "deleted"}


@router.post("/workouts/{workout_id}/exercises", status_code=201)
def add_exercise_to_workout(workout_id: int, body: AddExercise, user: User, db: Db):
    workout = own_workout(db, workout_id, user)
    found(
        db.execute(
            "select 1 from exercises where id = %s and user_id = %s and archived_at is null", (body.exercise_id, user)
        ).fetchone(),
        "Exercise not found",
    )
    we = db.execute(
        """insert into workout_exercises (user_id, workout_id, exercise_id, position)
           values (%s, %s, %s, (select coalesce(max(position), -1) + 1 from workout_exercises where workout_id = %s))
           returning id""",
        (user, workout_id, body.exercise_id, workout_id),
    ).fetchone()
    return workout_exercise_items(db, user, workout, we["id"])[0]


@router.delete("/workout-exercises/{we_id}")
def remove_exercise_from_workout(we_id: int, user: User, db: Db):
    found(db.execute("delete from workout_exercises where id = %s and user_id = %s returning id", (we_id, user)).fetchone())
    return {"result": "deleted"}


@router.put("/workout-exercises/{we_id}/sets")
def save_sets(we_id: int, body: SetsIn, user: User, db: Db):
    found(db.execute("select 1 from workout_exercises where id = %s and user_id = %s", (we_id, user)).fetchone())
    db.execute("delete from exercise_sets where workout_exercise_id = %s", (we_id,))
    if body.sets:
        with db.cursor() as cur:
            cur.executemany(
                "insert into exercise_sets (workout_exercise_id, set_number, set_type, weight_kg, reps) values (%s, %s, %s, %s, %s)",
                [(we_id, i + 1, s.set_type, s.weight_kg, s.reps) for i, s in enumerate(body.sets)],
            )
    db.execute("update workout_exercises set updated_at = now() where id = %s", (we_id,))
    return db.execute(
        "select set_number, set_type, weight_kg, reps from exercise_sets where workout_exercise_id = %s order by set_number", (we_id,)
    ).fetchall()
