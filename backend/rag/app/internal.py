"""Service-to-service API for the Node backend. Node has already authenticated the user
(Supabase JWT) and passes the user id; we re-check workspace membership against the DB
and take the role from there, never from the caller."""
import hmac
from uuid import UUID

from fastapi import APIRouter, Depends, File, Header, HTTPException, UploadFile
from pydantic import BaseModel, Field

from .auth import ROLE_RANK
from .config import settings
from .db import pool
from .ingestion import ingest_file

router = APIRouter(prefix="/internal", tags=["internal"])


class InternalChatIn(BaseModel):
    question: str = Field(min_length=1, max_length=2000)


def _service_key(x_internal_key: str = Header(default="")) -> None:
    if not settings.internal_api_key:
        raise HTTPException(503, "Internal API disabled: INTERNAL_API_KEY is not set")
    if not hmac.compare_digest(x_internal_key.encode(), settings.internal_api_key.encode()):
        raise HTTPException(401, "Invalid service key")


def _member(min_role: str):
    def dep(
        workspace_id: UUID,
        x_user_id: UUID = Header(),
        _: None = Depends(_service_key),
    ) -> dict:
        with pool.connection() as conn:
            row = conn.execute(
                "SELECT role FROM workspace_members WHERE workspace_id = %s AND user_id = %s",
                (str(workspace_id), str(x_user_id)),
            ).fetchone()
        if not row:
            raise HTTPException(404, "Workspace not found")
        if ROLE_RANK[row[0]] < ROLE_RANK[min_role]:
            raise HTTPException(403, f"Requires {min_role} role")
        return {"workspace_id": str(workspace_id), "user_id": str(x_user_id), "role": row[0]}

    return dep


@router.post("/workspaces/{workspace_id}/documents")
async def internal_upload(file: UploadFile = File(...), access: dict = Depends(_member("editor"))):
    data = await file.read()
    return ingest_file(access["workspace_id"], file.filename or "upload", data)


@router.post("/workspaces/{workspace_id}/chat")
def internal_chat(body: InternalChatIn, access: dict = Depends(_member("viewer"))):
    from .main import run_chat  # late import: main includes this router

    return run_chat(access["workspace_id"], access["user_id"], access["role"], body.question)
