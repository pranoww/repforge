"""Workout split: the user's ordered training days, each with body parts and an ordered exercise list."""
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from auth import User
from db import Db

router = APIRouter()


class SplitDayIn(BaseModel):
    id: int | str | None = None  # a server id from GET /split, or any temporary string for a new day
    name: str = Field(max_length=200)
    body_part_ids: list[int] = Field(default=[], max_length=50)
    exercise_ids: list[int] = Field(default=[], max_length=100)


class SplitIn(BaseModel):
    preset: Literal["ppl", "bro", "upper_lower", "full_body", "custom"] = "custom"
    days: list[SplitDayIn] = Field(max_length=14)


def unique(ids):
    return list(dict.fromkeys(ids))  # drop repeats, keep order


def read_split(db, user):
    split = db.execute("select preset from splits where user_id = %s", (user,)).fetchone()
    if split is None:
        return None
    split["days"] = db.execute(
        """select d.id, d.name,
                  coalesce((select json_agg(b.main_category_id order by mc.sort_order, mc.id)
                            from split_day_body_parts b
                            join main_categories mc on mc.id = b.main_category_id and mc.archived_at is null
                            where b.split_day_id = d.id), '[]'::json) as body_part_ids,
                  coalesce((select json_agg(x.exercise_id order by x.position)
                            from split_day_exercises x
                            join exercises e on e.id = x.exercise_id and e.archived_at is null
                            where x.split_day_id = d.id), '[]'::json) as exercise_ids
           from split_days d where d.user_id = %s order by d.position, d.id""",
        (user,),
    ).fetchall()
    return split


def check_owned(db, user, table, ids, what):
    if not ids:
        return
    query = {"main_categories": "select count(*) as n from main_categories where user_id = %s and archived_at is null and id = any(%s)",
             "exercises": "select count(*) as n from exercises where user_id = %s and archived_at is null and id = any(%s)"}[table]
    if db.execute(query, (user, ids)).fetchone()["n"] != len(ids):
        raise HTTPException(422, f"Some {what} no longer exist. Reload and try again.")


@router.get("/split")
def get_split(user: User, db: Db):
    return read_split(db, user)


@router.put("/split")
def save_split(body: SplitIn, user: User, db: Db):
    """Replace the whole split. Known day ids are updated in place (so workouts keep their link); others are created."""
    if not body.days:
        raise HTTPException(422, "Add at least one day.")
    for d in body.days:
        d.name = d.name.strip()
        if not d.name:
            raise HTTPException(422, "Every day needs a name.")
        if len(d.name) > 60:
            raise HTTPException(422, "Day names can be at most 60 characters.")
        d.body_part_ids, d.exercise_ids = unique(d.body_part_ids), unique(d.exercise_ids)
    check_owned(db, user, "main_categories", unique(i for d in body.days for i in d.body_part_ids), "body parts")
    check_owned(db, user, "exercises", unique(i for d in body.days for i in d.exercise_ids), "exercises")

    db.execute(
        """insert into splits (user_id, preset) values (%s, %s)
           on conflict (user_id) do update set preset = excluded.preset, updated_at = now()""",
        (user, body.preset),
    )
    existing = {r["id"] for r in db.execute("select id from split_days where user_id = %s", (user,)).fetchall()}
    kept = []
    for pos, d in enumerate(body.days):
        day_id = int(d.id) if str(d.id).isdigit() and int(d.id) in existing and int(d.id) not in kept else None
        if day_id is None:
            day_id = db.execute(
                "insert into split_days (user_id, name, position) values (%s, %s, %s) returning id", (user, d.name, pos)
            ).fetchone()["id"]
        else:
            db.execute("update split_days set name = %s, position = %s where id = %s and user_id = %s", (d.name, pos, day_id, user))
        kept.append(day_id)
    # Few round trips whatever the number of days: clear and refill every day's lists at once.
    db.execute("delete from split_days where user_id = %s and not (id = any(%s))", (user, kept))
    db.execute("delete from split_day_body_parts where user_id = %s", (user,))
    db.execute("delete from split_day_exercises where user_id = %s", (user,))
    with db.cursor() as cur:
        parts = [(day_id, bp, user) for day_id, d in zip(kept, body.days) for bp in d.body_part_ids]
        exes = [(day_id, ex, user, i) for day_id, d in zip(kept, body.days) for i, ex in enumerate(d.exercise_ids)]
        if parts:
            cur.executemany("insert into split_day_body_parts (split_day_id, main_category_id, user_id) values (%s, %s, %s)", parts)
        if exes:
            cur.executemany(
                "insert into split_day_exercises (split_day_id, exercise_id, user_id, position) values (%s, %s, %s, %s)", exes
            )
    return read_split(db, user)
