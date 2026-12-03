import os
import secrets
import sys
import time
from pathlib import Path

import httpx
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from main import app  # noqa: E402

AUTH = os.environ["NEON_AUTH_BASE_URL"]
api = TestClient(app)


def new_user_token(label):
    """Sign up a fresh Neon Auth user (dev branch only) and return a JWT for it."""
    with httpx.Client(headers={"Origin": "http://localhost:3000"}) as c:
        email = f"repforge.test+{label}{int(time.time() * 1000)}@example.com"
        r = c.post(f"{AUTH}/sign-up/email", json={"name": label, "email": email, "password": secrets.token_urlsafe(16) + "A1"})
        assert r.status_code == 200, r.text
        return c.get(f"{AUTH}/token").json()["token"]


def h(token):
    return {"Authorization": f"Bearer {token}"}
