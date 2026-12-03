import datetime as dt
from contextlib import asynccontextmanager
import os
from decimal import Decimal
from enum import Enum
from typing import Annotated
from uuid import UUID

from dotenv import load_dotenv

load_dotenv()

from fastapi import Depends, FastAPI, HTTPException  # noqa: E402
from pydantic import BaseModel, Field  # noqa: E402

from auth import current_user_id  # noqa: E402
from validation import Day, Num  # noqa: E402
from db import get_db, pool  # noqa: E402
from body import router as body_router  # noqa: E402
from progress import router as progress_router  # noqa: E402
from workouts import router as workouts_router  # noqa: E402

# Interactive docs only when API_DOCS=1 (local dev); in production the schema is not published.
_docs = os.environ.get("API_DOCS") == "1"


@asynccontextmanager
async def lifespan(_app):
    yield
    pool.close()  # return connections to Neon on shutdown


app = FastAPI(title="RepForge API", lifespan=lifespan, docs_url="/docs" if _docs else None, redoc_url=None, openapi_url="/openapi.json" if _docs else None)
app.include_router(workouts_router)
app.include_router(body_router)
app.include_router(progress_router)
User = Annotated[UUID, Depends(current_user_id)]
Db = Annotated[object, Depends(get_db)]

DEFAULT_BODY_PARTS = ["Chest", "Back", "Shoulders", "Biceps", "Triceps", "Legs", "Abs", "Forearms", "Calves", "Glutes"]


class Goal(str, Enum):
    weight_loss = "weight_loss"
    body_recomposition = "body_recomposition"
    weight_gain = "weight_gain"
    muscle_gain = "muscle_gain"


class ProfileIn(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    height_cm: Num(1, ge=50, le=300)
    fitness_goal: Goal
    date_of_birth: Day | None = None
    gender: str | None = Field(default=None, max_length=50)
    weight_kg: Num(2, gt=0, lt=700) | None = None  # required when the profile is first created
    today: Day | None = None  # the user's local date; server date if omitted


@app.get("/health")
def health(db: Db):
    db.execute("select 1")
    return {"ok": True, "db": "connected"}


PROFILE_SQL = """
select p.name, p.height_cm, p.fitness_goal, p.date_of_birth, p.gender,
       (select weight_kg from body_measurements m
         where m.user_id = p.user_id and m.weight_kg is not null
         order by measured_on desc limit 1) as weight_kg
from user_profiles p where p.user_id = %s
"""


@app.get("/profile")
def get_profile(user: User, db: Db):
    row = db.execute(PROFILE_SQL, (user,)).fetchone()
    if not row:
        raise HTTPException(404, "No profile yet")
    return row


@app.put("/profile")
def save_profile(body: ProfileIn, user: User, db: Db):
    """Create or update the profile. On first save, also records the first weight and seeds default body parts."""
    is_new = db.execute("select 1 from user_profiles where user_id = %s", (user,)).fetchone() is None
    if is_new and body.weight_kg is None:
        raise HTTPException(422, "weight_kg is required when creating a profile")

    db.execute(
        """insert into user_profiles (user_id, name, height_cm, fitness_goal, date_of_birth, gender)
           values (%s, %s, %s, %s, %s, %s)
           on conflict (user_id) do update set name = excluded.name, height_cm = excluded.height_cm,
             fitness_goal = excluded.fitness_goal, date_of_birth = excluded.date_of_birth,
             gender = excluded.gender, updated_at = now()""",
        (user, body.name.strip(), body.height_cm, body.fitness_goal.value, body.date_of_birth, body.gender),
    )
    if body.weight_kg is not None:
        db.execute(
            """insert into body_measurements (user_id, measured_on, weight_kg) values (%s, %s, %s)
               on conflict (user_id, measured_on) do update set weight_kg = excluded.weight_kg, updated_at = now()""",
            (user, body.today or dt.date.today(), body.weight_kg),
        )
    if is_new:
        with db.cursor() as cur:
            cur.executemany(
                "insert into main_categories (user_id, name, sort_order) values (%s, %s, %s) on conflict do nothing",
                [(user, name, i) for i, name in enumerate(DEFAULT_BODY_PARTS)],
            )
    return db.execute(PROFILE_SQL, (user,)).fetchone()
