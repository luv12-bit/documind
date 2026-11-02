import hashlib
import io

import numpy as np
from langchain_text_splitters import RecursiveCharacterTextSplitter
from pypdf import PdfReader

from .db import pool
from .embeddings import embedder

splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=150)


def _parse(filename: str, data: bytes) -> list[tuple[str, dict]]:
    """Returns [(text, metadata)] segments."""
    if filename.lower().endswith(".pdf"):
        reader = PdfReader(io.BytesIO(data))
        return [
            ((page.extract_text() or "").replace("\x00", ""), {"page": i + 1})
            for i, page in enumerate(reader.pages)
        ]
    return [(data.decode("utf-8", errors="ignore").replace("\x00", ""), {})]


def ingest_file(workspace_id: str, filename: str, data: bytes) -> dict:
    content_hash = hashlib.sha256(data).hexdigest()

    # 1) idempotency check + create the row as 'processing' (committed immediately)
    with pool.connection() as conn:
        existing = conn.execute(
            """SELECT id, status FROM documents
               WHERE workspace_id = %s AND content_hash = %s""",
            (workspace_id, content_hash),
        ).fetchone()
        if existing and existing[1] != "failed":
            return {"doc_id": str(existing[0]), "status": "duplicate", "chunks": 0}
        if existing:  # retry a previously failed ingest
            conn.execute("DELETE FROM documents WHERE id = %s", (existing[0],))

        doc_id = conn.execute(
            """INSERT INTO documents (workspace_id, filename, content_hash, status)
               VALUES (%s, %s, %s, 'processing') RETURNING id""",
            (workspace_id, filename, content_hash),
        ).fetchone()[0]

    # 2) parse, chunk, embed, store; flip status to ready/failed
    try:
        pieces: list[tuple[str, dict]] = []
        for text, meta in _parse(filename, data):
            for chunk in splitter.split_text(text):
                pieces.append((chunk, meta))
        if not pieces:
            raise ValueError("No extractable text")

        vectors = embedder.embed_documents([p[0] for p in pieces])

        from psycopg.types.json import Jsonb

        with pool.connection() as conn:
            with conn.cursor() as cur:
                cur.executemany(
                    """INSERT INTO chunks
                       (workspace_id, doc_id, chunk_text, embedding, chunk_index, metadata)
                       VALUES (%s, %s, %s, %s, %s, %s)""",
                    [
                        (workspace_id, doc_id, text, np.array(vec), i, Jsonb(meta))
                        for i, ((text, meta), vec) in enumerate(zip(pieces, vectors))
                    ],
                )
            conn.execute("UPDATE documents SET status = 'ready' WHERE id = %s", (doc_id,))
        return {"doc_id": str(doc_id), "status": "ready", "chunks": len(pieces)}

    except Exception as e:
        with pool.connection() as conn:
            conn.execute("UPDATE documents SET status = 'failed' WHERE id = %s", (doc_id,))
        return {"doc_id": str(doc_id), "status": "failed", "error": str(e), "chunks": 0}