"""Phase 3: body measurements (one row per user per day; history is never overwritten by other days)."""
import datetime as dt
from decimal import Decimal
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field, model_validator

from auth import current_user_id
from validation import Day, Num
from db import get_db

router = APIRouter()
User = Annotated[UUID, Depends(current_user_id)]
Db = Annotated[object, Depends(get_db)]

FIELDS = ["weight_kg", "body_fat_pct", "waist_cm", "chest_cm", "arm_cm", "thigh_cm", "hip_cm", "neck_cm"]
Cm = Num(1, gt=0, le=Decimal("9999.9")) | None


class MeasurementIn(BaseModel):
    measured_on: Day
    weight_kg: Num(2, gt=0, lt=700) | None = None
    body_fat_pct: Num(1, ge=0, le=100) | None = None
    waist_cm: Cm = None
    chest_cm: Cm = None
    arm_cm: Cm = None
    thigh_cm: Cm = None
    hip_cm: Cm = None
    neck_cm: Cm = None
    notes: str | None = Field(default=None, max_length=1000)

    @model_validator(mode="after")
    def at_least_one(self):
        if all(getattr(self, f) is None for f in FIELDS):
            raise ValueError("Enter at least one measurement.")
        return self


SELECT = """select id, measured_on, weight_kg, body_fat_pct, waist_cm, chest_cm, arm_cm, thigh_cm, hip_cm, neck_cm, notes,
                   round(avg(weight_kg) over (order by measured_on range between interval '6 days' preceding and current row), 2)
                     as weight_avg_7d
            from body_measurements where user_id = %(user)s"""


@router.get("/measurements")
def list_measurements(
    user: User,
    db: Db,
    from_: Annotated[Day | None, Query(alias="from")] = None,
    to: Day | None = None,
):
    """Oldest first (chart order). weight_avg_7d smooths daily water-weight swings."""
    # The 7-day average must see the 6 days before `from`, so filter after computing it.
    return db.execute(
        f"""select * from ({SELECT}) m
            where (%(from)s::date is null or measured_on >= %(from)s) and (%(to)s::date is null or measured_on <= %(to)s)
            order by measured_on""",
        {"user": user, "from": from_, "to": to},
    ).fetchall()


@router.put("/measurements")
def save_measurement(body: MeasurementIn, user: User, db: Db):
    """Create or replace the entry for that day (the whole row is replaced: send every value you want kept)."""
    cols = FIELDS + ["notes"]
    values = [getattr(body, c) for c in cols]
    row = db.execute(
        f"""insert into body_measurements (user_id, measured_on, {", ".join(cols)})
            values (%s, %s, {", ".join(["%s"] * len(cols))})
            on conflict (user_id, measured_on) do update set
              {", ".join(f"{c} = excluded.{c}" for c in cols)}, updated_at = now()
            returning id""",
        (user, body.measured_on, *values),
    ).fetchone()
    return db.execute(f"select * from ({SELECT}) m where id = %(id)s", {"user": user, "id": row["id"]}).fetchone()


@router.delete("/measurements/{measurement_id}")
def delete_measurement(measurement_id: int, user: User, db: Db):
    if not db.execute(
        "delete from body_measurements where id = %s and user_id = %s returning id", (measurement_id, user)
    ).fetchone():
        raise HTTPException(404, "Not found")
    return {"result": "deleted"}
