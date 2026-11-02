import { env } from '../config/env.js';

/**
 * Client for the Python RAG service (./rag). Node has already authenticated
 * the user and checked workspace membership; we pass the verified user id and
 * a shared service key, and the RAG service re-checks membership itself.
 */

const TIMEOUT_MS = 120_000; // embedding + rerank + LLM calls can be slow

export class RagError extends Error {
  constructor(status, detail) {
    super(typeof detail === 'string' ? detail : JSON.stringify(detail));
    this.status = status;
  }
}

async function call(path, userId, init) {
  let res;
  try {
    res = await fetch(`${env.RAG_SERVICE_URL}/internal${path}`, {
      ...init,
      headers: { ...init.headers, 'X-Internal-Key': env.INTERNAL_API_KEY, 'X-User-Id': userId },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    throw new RagError(503, `RAG service unreachable (${err.message})`);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new RagError(res.status, body.detail ?? body);
  return body;
}

/** Uploads a file to the RAG service: parse -> chunk -> embed -> store. */
export function ingestDocument({ workspaceId, userId, buffer, filename, mimetype }) {
  const form = new FormData();
  form.append('file', new Blob([buffer], { type: mimetype || 'application/octet-stream' }), filename);
  return call(`/workspaces/${workspaceId}/documents`, userId, { method: 'POST', body: form });
}

/** Runs the RAG graph (retrieve, rerank, answer, tools) and logs both chat turns. */
export function askRag({ workspaceId, userId, question }) {
  return call(`/workspaces/${workspaceId}/chat`, userId, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
  });
}
