"""Shared input types. Numbers are rounded to the column's scale BEFORE the bounds check, so a value can never
pass validation and then overflow or break a CHECK constraint in Postgres (which would be a 500)."""
import datetime as dt
from decimal import ROUND_HALF_UP, Decimal, InvalidOperation
from typing import Annotated

from pydantic import BeforeValidator, Field


def _scale(places):
    q = Decimal(1).scaleb(-places)

    def round_it(v):
        if v is None:
            return v
        if isinstance(v, bool) or not isinstance(v, (int, float, str, Decimal)):
            raise ValueError("must be a number")
        try:
            d = Decimal(str(v).strip())
            if not d.is_finite():
                raise ValueError
            return d.quantize(q, ROUND_HALF_UP)
        except (InvalidOperation, ValueError):  # "abc", "NaN", "Infinity", absurdly large exponents
            raise ValueError("must be a number") from None

    return BeforeValidator(round_it)


def Num(places, **bounds):
    return Annotated[Decimal, _scale(places), Field(**bounds)]


# A calendar day the app will accept anywhere (workouts, measurements, "today").
Day = Annotated[dt.date, Field(ge=dt.date(1900, 1, 1), le=dt.date(2100, 12, 31))]
