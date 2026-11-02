import time
from uuid import UUID

import httpx
from fastapi import Depends, Header, HTTPException

from .config import settings
from .db import pool

ROLE_RANK = {"viewer": 1, "editor": 2, "owner": 3}

_http = httpx.Client(timeout=5.0)
_cache: dict[str, tuple[str, float]] = {}  # token -> (user_id, expires_at)
_TTL = 60  # seconds


def current_user_id(authorization: str = Header(...)) -> str:
    token = authorization.removeprefix("Bearer ").strip()

    hit = _cache.get(token)
    if hit and hit[1] > time.time():
        return hit[0]

    try:
        r = _http.get(
            f"{settings.supabase_url}/auth/v1/user",
            headers={"Authorization": f"Bearer {token}", "apikey": settings.supabase_anon_key},
        )
    except httpx.HTTPError:
        raise HTTPException(503, "Auth service unreachable")
    if r.status_code != 200:
        raise HTTPException(401, "Invalid or expired token")

    user_id = r.json()["id"]
    _cache[token] = (user_id, time.time() + _TTL)
    return user_id


def workspace_access(min_role: str = "viewer"):
    """Dependency factory: verifies membership + minimum role for {workspace_id}."""

    def dep(workspace_id: UUID, user_id: str = Depends(current_user_id)) -> dict:
        with pool.connection() as conn:
            row = conn.execute(
                "SELECT role FROM workspace_members WHERE workspace_id = %s AND user_id = %s",
                (str(workspace_id), user_id),
            ).fetchone()
        if not row:
            raise HTTPException(404, "Workspace not found")  # don't leak existence
        if ROLE_RANK[row[0]] < ROLE_RANK[min_role]:
            raise HTTPException(403, f"Requires {min_role} role")
        return {"workspace_id": str(workspace_id), "user_id": user_id, "role": row[0]}

    return dep