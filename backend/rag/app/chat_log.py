from psycopg.types.json import Jsonb

from .db import pool


def save_message(
    workspace_id: str,
    user_id: str,
    role: str,
    content: str,
    retrieved_chunks: list[dict] | None = None,
) -> None:
    with pool.connection() as conn:
        conn.execute(
            """INSERT INTO chat_messages
               (workspace_id, user_id, role, content, retrieved_chunks)
               VALUES (%s, %s, %s, %s, %s)""",
            (
                workspace_id,
                user_id,
                role,
                content,
                Jsonb(retrieved_chunks) if retrieved_chunks is not None else None,
            ),
        )


def list_messages(workspace_id: str, user_id: str, limit: int = 50) -> list[dict]:
    with pool.connection() as conn:
        rows = conn.execute(
            """SELECT role, content, retrieved_chunks, created_at
               FROM chat_messages
               WHERE workspace_id = %s AND user_id = %s
               ORDER BY created_at DESC LIMIT %s""",
            (workspace_id, user_id, limit),
        ).fetchall()
    return [
        {"role": r[0], "content": r[1], "retrieved_chunks": r[2], "created_at": r[3]}
        for r in reversed(rows)
    ]