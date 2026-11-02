import json
import logging
import time
from dataclasses import dataclass
from datetime import date
from typing import Any, Callable, Literal
from urllib.parse import urlparse

import httpx
from psycopg.types.json import Jsonb
from pydantic import BaseModel, ConfigDict, Field, ValidationError

from .auth import ROLE_RANK
from .db import pool
from .guards import INJECTION_RE
from .ingestion import ingest_file

logger = logging.getLogger(__name__)

ALLOWED_WEBHOOK_HOSTS = ("hooks.slack.com", "discord.com", "discordapp.com")


@dataclass
class ToolContext:
    workspace_id: str  # always from the checked URL, never from the model
    user_id: str
    role: str


class ToolError(Exception):
    """Message is safe to show to the model and the user."""


# ---------- strict argument models ----------
class StrictArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")


class SaveTaskArgs(StrictArgs):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    due_date: date | None = Field(default=None, description="YYYY-MM-DD")
    priority: Literal["low", "medium", "high"] = "medium"


class SendNotificationArgs(StrictArgs):
    message: str = Field(min_length=1, max_length=1000)


class CreateSummaryDocArgs(StrictArgs):
    title: str = Field(min_length=1, max_length=120)
    content: str = Field(min_length=1, max_length=20000)


class FlagForReviewArgs(StrictArgs):
    target_type: Literal["document", "answer"]
    target: str | None = Field(
        default=None, max_length=200,
        description="For target_type=document: the exact file name. Leave empty for 'answer' (flags your previous answer).",
    )
    reason: str = Field(min_length=1, max_length=500)
    
    
class ListTasksArgs(StrictArgs):
    priority: Literal["low", "medium", "high"] | None = None
    due_before: date | None = Field(
        default=None, description="YYYY-MM-DD. Only tasks due on or before this date."
    )
    limit: int = Field(default=20, ge=1, le=50)


# ---------- handlers ----------
def webhook_url_allowed(url: str) -> bool:
    u = urlparse(url)
    host = u.hostname or ""
    return u.scheme == "https" and any(host == h or host.endswith("." + h) for h in ALLOWED_WEBHOOK_HOSTS)


def _save_task(ctx: ToolContext, a: SaveTaskArgs) -> dict:
    with pool.connection() as conn:
        dup = conn.execute(
            """SELECT id FROM tasks
               WHERE workspace_id = %s AND lower(title) = lower(%s)
                 AND due_date IS NOT DISTINCT FROM %s
                 AND created_at > now() - interval '10 minutes'""",
            (ctx.workspace_id, a.title, a.due_date),
        ).fetchone()
        if dup:
            return {"task_id": str(dup[0]), "title": a.title, "duplicate": True}
        row = conn.execute(
            """INSERT INTO tasks (workspace_id, title, description, due_date, priority)
               VALUES (%s, %s, %s, %s, %s) RETURNING id""",
            (ctx.workspace_id, a.title, a.description, a.due_date, a.priority),
        ).fetchone()
    return {
        "task_id": str(row[0]), "title": a.title, "priority": a.priority,
        "due_date": a.due_date.isoformat() if a.due_date else None,
    }


def _send_notification(ctx: ToolContext, a: SendNotificationArgs) -> dict:
    with pool.connection() as conn:
        row = conn.execute("SELECT webhook_url FROM workspaces WHERE id = %s", (ctx.workspace_id,)).fetchone()
    url = row[0] if row else None
    if not url:
        raise ToolError("No webhook is configured for this workspace")
    if not webhook_url_allowed(url):
        raise ToolError("The configured webhook host is not allowed")

    text = a.message.replace("@everyone", "everyone").replace("@here", "here")
    payload = {"content": text} if "discord" in (urlparse(url).hostname or "") else {"text": text}
    try:
        r = httpx.post(url, json=payload, timeout=10)
    except httpx.HTTPError:
        raise ToolError("Could not reach the webhook")
    if r.status_code >= 300:
        raise ToolError(f"Webhook returned status {r.status_code}")
    return {"sent": True}


def _create_summary_doc(ctx: ToolContext, a: CreateSummaryDocArgs) -> dict:
    if INJECTION_RE.search(a.content) or INJECTION_RE.search(a.title):
        raise ToolError("The content looks unsafe, so it was not saved")
    title = " ".join(a.title.split())
    filename = f"AI summary - {title}.md"  # provenance: marks it as AI-generated
    res = ingest_file(ctx.workspace_id, filename, a.content.encode("utf-8"))
    if res["status"] == "failed":
        raise ToolError("Could not index the document")
    return {"doc_id": res["doc_id"], "filename": filename, "status": res["status"], "chunks": res.get("chunks", 0)}


def _flag_for_review(ctx: ToolContext, a: FlagForReviewArgs) -> dict:
    with pool.connection() as conn:
        if a.target_type == "document":
            if not a.target:
                raise ToolError("Say which document to flag (exact file name)")
            rows = conn.execute(
                """SELECT id, filename FROM documents
                   WHERE workspace_id = %s AND (id::text = %s OR lower(filename) = lower(%s))""",
                (ctx.workspace_id, a.target, a.target),
            ).fetchall()
            if not rows:
                raise ToolError("Document not found in this workspace")
            if len(rows) > 1:
                raise ToolError("More than one document matches; use the exact file name")
            target_id, label = rows[0][0], rows[0][1]
        else:
            row = conn.execute(
                """SELECT id FROM chat_messages
                   WHERE workspace_id = %s AND user_id = %s AND role = 'assistant'
                   ORDER BY created_at DESC LIMIT 1""",
                (ctx.workspace_id, ctx.user_id),
            ).fetchone()
            if not row:
                raise ToolError("There is no previous answer to flag")
            target_id, label = row[0], "previous answer"

        flag = conn.execute(
            """INSERT INTO flags (workspace_id, target_type, target_id, reason)
               VALUES (%s, %s, %s, %s) RETURNING id""",
            (ctx.workspace_id, a.target_type, target_id, a.reason),
        ).fetchone()
    return {"flag_id": str(flag[0]), "flagged": label, "reason": a.reason}



def _list_tasks(ctx: ToolContext, a: ListTasksArgs) -> dict:
    sql = """SELECT title, description, due_date, priority, created_at
             FROM tasks WHERE workspace_id = %s"""
    params: list = [ctx.workspace_id]
    if a.priority:
        sql += " AND priority = %s"
        params.append(a.priority)
    if a.due_before:
        sql += " AND due_date IS NOT NULL AND due_date <= %s"
        params.append(a.due_before)
    sql += " ORDER BY due_date ASC NULLS LAST, created_at DESC LIMIT %s"
    params.append(a.limit)

    with pool.connection() as conn:
        rows = conn.execute(sql, params).fetchall()

    tasks = [
        {
            "title": r[0],
            "description": (r[1] or "")[:200] or None,
            "due_date": r[2].isoformat() if r[2] else None,
            "priority": r[3],
            "created": r[4].date().isoformat(),
        }
        for r in rows
    ]
    return {"count": len(tasks), "tasks": tasks}

# ---------- registry ----------
@dataclass
class ToolSpec:
    name: str
    description: str
    args_model: type[BaseModel]
    handler: Callable[[ToolContext, Any], dict]
    has_side_effect: bool
    min_role: str


REGISTRY: dict[str, ToolSpec] = {
    s.name: s
    for s in [
        ToolSpec("save_task",
                 "Create a task in this workspace's task list. Use only when the user asks to add or create a task or reminder.",
                 SaveTaskArgs, _save_task, True, "editor"),
        ToolSpec("send_notification",
                 "Post a short message to the workspace's Slack/Discord channel. Use only when the user asks to notify, ping or alert the team.",
                 SendNotificationArgs, _send_notification, True, "editor"),
        ToolSpec("create_summary_doc",
                 "Save a summary or note as a new searchable document in this workspace. Use only when the user asks to save a summary or write a doc.",
                 CreateSummaryDocArgs, _create_summary_doc, True, "editor"),
        ToolSpec("flag_for_review",
                 "Flag a document, or your previous answer, for human review. Use only when the user asks to flag or report something.",
                 FlagForReviewArgs, _flag_for_review, True, "viewer"),
        ToolSpec("list_tasks",
                 "List tasks in this workspace, optionally filtered by priority or due date. Use when the user asks to see, list or check tasks.",
                 ListTasksArgs, _list_tasks, False, "viewer"),
    ]
}


def tools_for_turn(role: str, tainted: bool) -> set[str]:
    """Which tools exist for this turn. Role-gated; side-effect tools removed if a chunk looked like an injection."""
    return {
        n for n, s in REGISTRY.items()
        if ROLE_RANK[role] >= ROLE_RANK[s.min_role] and not (tainted and s.has_side_effect)
    }


def openai_tool_declarations(allowed: set[str]) -> list[dict]:
    return [
        {"type": "function", "function": {
            "name": s.name, "description": s.description,
            "parameters": s.args_model.model_json_schema(),
        }}
        for s in REGISTRY.values() if s.name in allowed
    ]


# ---------- execution + logging ----------
def _dumps(o):
    return json.dumps(o, default=str)


def _finish(ctx, name, args, status, t0, result=None, error=None):
    latency = int((time.monotonic() - t0) * 1000)
    try:
        with pool.connection() as conn:
            conn.execute(
                """INSERT INTO tool_calls
                   (workspace_id, tool_name, arguments, status, result, error_message, latency_ms)
                   VALUES (%s, %s, %s, %s, %s, %s, %s)""",
                (ctx.workspace_id, name, Jsonb(args, dumps=_dumps), status,
                 Jsonb(result, dumps=_dumps) if result is not None else None, error, latency),
            )
    except Exception:
        logger.exception("failed to log tool call")

    record = {"tool_name": name, "arguments": args, "status": status,
              "result": result, "error": error, "latency_ms": latency}
    payload = {"status": status}
    if result is not None:
        payload["result"] = result
    if error:
        payload["error"] = error
    return record, payload


def run_tool(ctx: ToolContext, name: str, raw_args: Any, allowed: set[str]) -> tuple[dict, dict]:
    """Never raises. Returns (record for the client, payload for the model)."""
    t0 = time.monotonic()
    args = raw_args if isinstance(raw_args, dict) else {"raw": str(raw_args)[:500]}

    spec = REGISTRY.get(name)
    if spec is None or name not in allowed:
        return _finish(ctx, name, args, "rejected", t0, error="tool not available")
    if ROLE_RANK[ctx.role] < ROLE_RANK[spec.min_role]:
        return _finish(ctx, name, args, "rejected", t0, error="insufficient role")

    try:
        parsed = spec.args_model.model_validate(args)
    except ValidationError as e:
        msg = "; ".join(f"{'.'.join(map(str, x['loc']))}: {x['msg']}" for x in e.errors())[:500]
        return _finish(ctx, name, args, "rejected", t0, error=f"invalid arguments: {msg}")

    safe_args = parsed.model_dump(mode="json")
    try:
        result = spec.handler(ctx, parsed)
    except ToolError as e:
        return _finish(ctx, name, safe_args, "failed", t0, error=str(e))
    except Exception:
        logger.exception("tool %s failed", name)
        return _finish(ctx, name, safe_args, "failed", t0, error="tool execution failed")
    return _finish(ctx, name, safe_args, "success", t0, result=result)