import os
import time
from typing import Annotated
from urllib.parse import urlsplit
from uuid import UUID

import jwt
from fastapi import Depends, Header, HTTPException

JWKS_URL = os.environ["NEON_AUTH_JWKS_URL"]
# Neon Auth sets iss and aud to the auth host's origin, which is also the JWKS URL's origin.
ISSUER = "{0.scheme}://{0.netloc}".format(urlsplit(JWKS_URL))
_jwks = jwt.PyJWKClient(JWKS_URL, cache_keys=True)
_last_refresh = 0.0


def _signing_key(token):
    """Key for the token's kid. An unknown kid re-fetches the JWKS at most once a minute (handles Neon key rotation
    without letting forged tokens with random kids make us hammer the JWKS endpoint)."""
    global _last_refresh
    kid = jwt.get_unverified_header(token).get("kid")
    keys = {k.key_id: k.key for k in _jwks.get_signing_keys()}  # cached by PyJWKClient
    if kid not in keys and time.monotonic() - _last_refresh > 60:
        _last_refresh = time.monotonic()
        keys = {k.key_id: k.key for k in _jwks.get_signing_keys(refresh=True)}
    if kid not in keys:
        raise jwt.InvalidTokenError("Unknown signing key")
    return keys[kid]


def current_user_id(authorization: str = Header(default="")) -> UUID:
    """FastAPI dependency: the verified Neon Auth user id. Every query must filter by it."""
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(401, "Missing bearer token")
    try:
        key = _signing_key(token)
        claims = jwt.decode(
            token, key, algorithms=["EdDSA"], issuer=ISSUER, audience=ISSUER, options={"require": ["exp", "sub"]}
        )
        return UUID(claims["sub"])
    except (jwt.PyJWTError, ValueError):
        raise HTTPException(401, "Invalid or expired token")


User = Annotated[UUID, Depends(current_user_id)]  # endpoint parameter type: the verified user id
