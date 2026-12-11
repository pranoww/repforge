import os
from typing import Annotated

from fastapi import Depends, HTTPException
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

# Opening a Neon connection costs ~6 network round trips (TCP + TLS + auth), so keep a few open and reuse them.
# Serverless instances that stay warm reuse the pool across requests. prepare_threshold=None: no server-side
# prepared statements, which is safe behind Neon's PgBouncer (transaction pooling).
pool = ConnectionPool(
    os.environ["DATABASE_URL"],
    min_size=1,
    max_size=int(os.environ.get("DB_POOL_MAX", "5")),
    max_idle=120,
    kwargs={"row_factory": dict_row, "prepare_threshold": None},
    check=ConnectionPool.check_connection,  # drop connections Neon closed while idle
    open=False,
)


def get_db():
    """FastAPI dependency: a pooled connection per request, committed if the handler succeeds, rolled back if not."""
    pool.open()  # no-op once open
    with pool.connection() as conn:
        yield conn


Db = Annotated[object, Depends(get_db)]  # endpoint parameter type: the request's connection


def found(row, what="Not found"):
    """Return the row, or raise 404 with the given message if the query found nothing."""
    if row is None:
        raise HTTPException(404, what)
    return row
