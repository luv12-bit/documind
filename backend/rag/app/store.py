import numpy as np
import math

from .db import pool
from .config import settings


def search_chunks(workspace_id: str, query_embedding: list[float], k: int) -> list[dict]:
    """The entire isolation mechanism lives in the WHERE clause."""
    vec = np.array(query_embedding)
    sql = """
        SELECT c.id, c.chunk_text, c.doc_id, c.chunk_index, c.metadata,
               d.filename, c.embedding <=> %s AS distance
        FROM chunks c
        JOIN documents d ON d.id = c.doc_id
        WHERE c.workspace_id = %s
          AND d.workspace_id = %s
          AND d.status = 'ready'
        ORDER BY c.embedding <=> %s
        LIMIT %s
    """
    with pool.connection() as conn:
        # ivfflat only scans `probes` lists (default 1) and the workspace filter is
        # applied afterwards, so raise it or you'll get too few rows back.
        conn.execute("SET LOCAL ivfflat.probes = 20")
        rows = conn.execute(sql, (vec, workspace_id, workspace_id, vec, k)).fetchall()

    return [
        {
            "chunk_id": str(r[0]),
            "text": r[1],
            "doc_id": str(r[2]),
            "chunk_index": r[3],
            "metadata": r[4],
            "filename": r[5],
            "distance": float(r[6]),
        }
        for r in rows
        if not math.isnan(r[6])
    ]
    
    
def hybrid_search(workspace_id: str, query_text: str, query_embedding: list[float], k: int) -> list[dict]:
    """Vector + keyword search fused with Reciprocal Rank Fusion. Always workspace-scoped."""
    sql = """
    WITH q AS (
      SELECT replace(plainto_tsquery('english', %(q)s)::text, '&', '|')::tsquery AS tsq
    ),
    vec AS (
      SELECT c.id, ROW_NUMBER() OVER (ORDER BY c.embedding <=> %(vec)s) AS rnk
      FROM chunks c JOIN documents d ON d.id = c.doc_id
      WHERE c.workspace_id = %(ws)s AND d.workspace_id = %(ws)s AND d.status = 'ready'
      ORDER BY c.embedding <=> %(vec)s
      LIMIT %(n)s
    ),
    kw AS (
      SELECT c.id,
             ROW_NUMBER() OVER (ORDER BY ts_rank_cd(to_tsvector('english', c.chunk_text), q.tsq) DESC) AS rnk
      FROM chunks c JOIN documents d ON d.id = c.doc_id CROSS JOIN q
      WHERE c.workspace_id = %(ws)s AND d.workspace_id = %(ws)s AND d.status = 'ready'
        AND to_tsvector('english', c.chunk_text) @@ q.tsq
      ORDER BY ts_rank_cd(to_tsvector('english', c.chunk_text), q.tsq) DESC
      LIMIT %(n)s
    ),
    fused AS (
      SELECT id, SUM(1.0 / (%(k)s::int + rnk)) AS rrf
      FROM (SELECT id, rnk FROM vec UNION ALL SELECT id, rnk FROM kw) u
      GROUP BY id
    )
    SELECT c.id, c.chunk_text, c.doc_id, c.chunk_index, c.metadata, d.filename,
           f.rrf, c.embedding <=> %(vec)s AS distance
    FROM fused f
    JOIN chunks c ON c.id = f.id
    JOIN documents d ON d.id = c.doc_id
    ORDER BY f.rrf DESC
    LIMIT %(n)s
    """
    params = {
        "vec": np.array(query_embedding),
        "ws": workspace_id,
        "q": query_text,
        "n": k,
        "k": settings.rrf_k,
    }
    with pool.connection() as conn:
        conn.execute("SET LOCAL ivfflat.probes = 100")
        rows = conn.execute(sql, params).fetchall()

    return [
        {
            "chunk_id": str(r[0]),
            "text": r[1],
            "doc_id": str(r[2]),
            "chunk_index": r[3],
            "metadata": r[4],
            "filename": r[5],
            "rrf": float(r[6]),
            "distance": float(r[7]),
        }
        for r in rows
        if r[7] is not None and not math.isnan(r[7])
    ]


def fetch_neighbors(workspace_id: str, wanted: dict[str, set[int]]) -> list[dict]:
    """wanted = {doc_id: {chunk_index, ...}}. Returns those chunks, workspace-scoped."""
    doc_ids = list(wanted.keys())
    all_idx = sorted({i for s in wanted.values() for i in s})
    sql = """
        SELECT doc_id, chunk_index, chunk_text
        FROM chunks
        WHERE workspace_id = %s
          AND doc_id = ANY(%s::uuid[])
          AND chunk_index = ANY(%s::int[])
    """
    with pool.connection() as conn:
        rows = conn.execute(sql, (workspace_id, doc_ids, all_idx)).fetchall()
    return [
        {"doc_id": str(r[0]), "chunk_index": r[1], "text": r[2]}
        for r in rows
        if r[1] in wanted.get(str(r[0]), set())
    ]