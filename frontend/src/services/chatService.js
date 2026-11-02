import { api, toError } from "./api";

function mapCitations(citations = []) {
  return citations.map((c) => ({
    docName: c.filename,
    page: c.metadata?.page,
    snippet: c.filename,
    chunkIds: c.chunk_ids,
    score: c.rerank_score,
  }));
}

// Cited passages double as the retrieval debug list (the backend returns no raw chunk text).
function mapChunks(citations = []) {
  return citations.map((c, i) => ({
    chunkId: c.chunk_ids?.[0] || `c${i}`,
    docName: c.filename,
    page: c.metadata?.page,
    text: "",
    similarityScore: typeof c.rerank_score === "number" ? c.rerank_score / 10 : null,
  }));
}

// Saved assistant rows keep the retrieval debug list; the kept ones are the cited passages.
function fromRetrieved(retrieved) {
  if (!Array.isArray(retrieved)) return { citations: [], chunks: [] };
  const kept = retrieved.filter((h) => h.kept);
  const chunks = kept.map((h, i) => ({
    chunkId: h.chunk_id || `c${i}`,
    docName: h.filename,
    page: undefined,
    text: "",
    similarityScore: typeof h.rerank_score === "number" ? h.rerank_score / 10 : null,
  }));
  const names = [...new Set(kept.map((h) => h.filename))];
  return { citations: names.map((docName) => ({ docName, snippet: docName })), chunks };
}

/**
 * Sends a question and resolves with the full answer (the backend does not stream).
 * @returns {Promise<{content, citations, chunks, toolCalls, grounded}>}
 */
export async function sendMessage(workspaceId, message, signal) {
  try {
    const { data } = await api.post(`/workspaces/${workspaceId}/chat`, { message }, { signal });
    return {
      content: data.answer,
      citations: mapCitations(data.citations),
      chunks: mapChunks(data.citations),
      toolCalls: data.toolCalls || [],
      grounded: data.grounded,
    };
  } catch (err) {
    if (err.code === "ERR_CANCELED") throw err;
    throw toError(err);
  }
}

export async function getChatHistory(workspaceId) {
  try {
    const { data } = await api.get(`/workspaces/${workspaceId}/chat/history`);
    return data.messages.map((m) => {
      const { citations, chunks } =
        m.role === "assistant" ? fromRetrieved(m.retrieved_chunks) : { citations: [], chunks: [] };
      return { id: m.id, role: m.role, content: m.content, streaming: false, citations, chunks };
    });
  } catch (err) {
    throw toError(err);
  }
}
