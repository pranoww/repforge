"""Apply backend/migrations/*.sql in filename order, each once. Usage: python migrate.py [dir]"""
import os
import sys
from pathlib import Path

import psycopg
from dotenv import load_dotenv


def migrate(directory):
    load_dotenv(Path(__file__).with_name(".env"))
    # Direct (unpooled) connection: Neon recommends it for schema changes.
    url = os.environ.get("DATABASE_URL_UNPOOLED") or os.environ["DATABASE_URL"]
    with psycopg.connect(url, autocommit=True) as conn:
        conn.execute(
            "create table if not exists schema_migrations (version text primary key, applied_at timestamptz not null default now())"
        )
        done = {row[0] for row in conn.execute("select version from schema_migrations")}
        for file in sorted(Path(directory).glob("*.sql")):
            if file.name in done:
                continue
            # shortcut: no lock against two runs at once; add pg_advisory_lock if migrations ever run from CI in parallel.
            with conn.transaction():  # a failing file rolls back fully and is not recorded
                conn.execute(file.read_text())
                conn.execute("insert into schema_migrations (version) values (%s)", (file.name,))
            print(f"applied {file.name}")
    print("migrations up to date")


if __name__ == "__main__":
    migrate(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).with_name("migrations"))
