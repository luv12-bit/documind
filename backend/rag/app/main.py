from fastapi import Depends, FastAPI, File, HTTPException, UploadFile
from pydantic import BaseModel
from .tools import webhook_url_allowed

from .auth import current_user_id, workspace_access
from .chat_log import list_messages, save_message
from .db import pool
from .graph.builder import rag_graph
from .ingestion import ingest_file
from .internal import router as internal_router




app = FastAPI(title="Multi-Workspace Document Assistant")
app.include_router(internal_router)


class WorkspaceIn(BaseModel):
    name: str


class ChatIn(BaseModel):
    question: str


@app.post("/workspaces")
def create_workspace(body: WorkspaceIn, user_id: str = Depends(current_user_id)):
    with pool.connection() as conn:  # one transaction: workspace + owner membership
        ws_id = conn.execute(
            "INSERT INTO workspaces (name, owner_id) VALUES (%s, %s) RETURNING id",
            (body.name, user_id),
        ).fetchone()[0]
        conn.execute(
            "INSERT INTO workspace_members (workspace_id, user_id, role) VALUES (%s, %s, 'owner')",
            (ws_id, user_id),
        )
    return {"id": str(ws_id), "name": body.name}


@app.get("/workspaces")
def my_workspaces(user_id: str = Depends(current_user_id)):
    with pool.connection() as conn:
        rows = conn.execute(
            """SELECT w.id, w.name, m.role
               FROM workspaces w JOIN workspace_members m ON m.workspace_id = w.id
               WHERE m.user_id = %s ORDER BY w.created_at DESC""",
            (user_id,),
        ).fetchall()
    return [{"id": str(r[0]), "name": r[1], "role": r[2]} for r in rows]


@app.post("/workspaces/{workspace_id}/documents")
async def upload_document(
    file: UploadFile = File(...), access: dict = Depends(workspace_access("editor"))
):
    data = await file.read()
    return ingest_file(access["workspace_id"], file.filename, data)


@app.get("/workspaces/{workspace_id}/documents")
def list_documents(access: dict = Depends(workspace_access("viewer"))):
    with pool.connection() as conn:
        rows = conn.execute(
            """SELECT id, filename, status, version, created_at
               FROM documents WHERE workspace_id = %s ORDER BY created_at DESC""",
            (access["workspace_id"],),
        ).fetchall()
    return [
        {"id": str(r[0]), "filename": r[1], "status": r[2], "version": r[3], "created_at": r[4]}
        for r in rows
    ]


def run_chat(ws: str, uid: str, role: str, question: str) -> dict:
    """Shared by the public (Supabase-token) route and the internal (Node backend) route."""
    history = list_messages(ws, uid, limit=6)  # read BEFORE saving the new question
    save_message(ws, uid, "user", question)

    out = rag_graph.invoke({
        "workspace_id": ws, "user_id": uid, "role": role,
        "question": question, "history": history,
    })

    debug = [
        {
            "chunk_id": h["chunk_id"],
            "filename": h["filename"],
            "distance": h["distance"],
            "rrf": h["rrf"],
            "rerank_score": h.get("rerank_score"),
            "kept": h.get("kept", False),
        }
        for h in out.get("retrieved", [])
    ]
    save_message(ws, uid, "assistant", out["answer"], retrieved_chunks=debug)

    return {
        "answer": out["answer"],
        "grounded": out["grounded"],
        "citations": out["citations"],
        "tool_calls": out.get("tool_calls", []),
        "search_query": out.get("search_query"),
    }


@app.post("/workspaces/{workspace_id}/chat")
def chat(body: ChatIn, access: dict = Depends(workspace_access("viewer"))):
    return run_chat(access["workspace_id"], access["user_id"], access["role"], body.question)


@app.get("/workspaces/{workspace_id}/messages")
def messages(access: dict = Depends(workspace_access("viewer"))):
    return list_messages(access["workspace_id"], access["user_id"])





class WebhookIn(BaseModel):
    webhook_url: str


@app.put("/workspaces/{workspace_id}/webhook")
def set_webhook(body: WebhookIn, access: dict = Depends(workspace_access("owner"))):
    if not webhook_url_allowed(body.webhook_url):
        raise HTTPException(400, "Only https Slack or Discord webhook URLs are allowed")
    with pool.connection() as conn:
        conn.execute("UPDATE workspaces SET webhook_url = %s WHERE id = %s",
                     (body.webhook_url, access["workspace_id"]))
    return {"ok": True}


@app.get("/workspaces/{workspace_id}/tool-calls")
def tool_call_log(access: dict = Depends(workspace_access("viewer"))):
    with pool.connection() as conn:
        rows = conn.execute(
            """SELECT tool_name, status, arguments, result, error_message, latency_ms, created_at
               FROM tool_calls WHERE workspace_id = %s ORDER BY created_at DESC LIMIT 50""",
            (access["workspace_id"],),
        ).fetchall()
    return [{"tool_name": r[0], "status": r[1], "arguments": r[2], "result": r[3],
             "error": r[4], "latency_ms": r[5], "created_at": r[6]} for r in rows]


@app.get("/workspaces/{workspace_id}/tasks")
def list_tasks(access: dict = Depends(workspace_access("viewer"))):
    with pool.connection() as conn:
        rows = conn.execute(
            """SELECT id, title, description, due_date, priority, created_at
               FROM tasks WHERE workspace_id = %s ORDER BY created_at DESC LIMIT 50""",
            (access["workspace_id"],),
        ).fetchall()
    return [{"id": str(r[0]), "title": r[1], "description": r[2], "due_date": r[3],
             "priority": r[4], "created_at": r[5]} for r in rows]