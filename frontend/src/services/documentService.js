import { api, toError } from "./api";

const STATUS_MAP = { ready: "done", processing: "chunking", failed: "failed" };

function mapDocument(d) {
  return {
    id: d.id,
    name: d.filename,
    size: d.size ?? null, // not stored by the backend
    version: d.version,
    status: STATUS_MAP[d.status] || d.status,
    uploadedAt: d.created_at,
  };
}

export async function getDocuments(workspaceId) {
  try {
    const { data } = await api.get(`/workspaces/${workspaceId}/documents`);
    return data.documents.map(mapDocument);
  } catch (err) {
    throw toError(err);
  }
}

/**
 * Uploads a file; the backend parses, chunks and embeds synchronously, so the
 * chunking/embedding stages are shown while waiting for the response.
 * @returns {Promise<{duplicate: boolean, document: object|null}>}
 */
export async function uploadDocument(workspaceId, file, onProgress) {
  if (!file.name.match(/\.(pdf|txt)$/i)) {
    onProgress({ progress: 0, status: "failed" });
    throw new Error("Unsupported file type — only .pdf and .txt are supported");
  }
  const form = new FormData();
  form.append("file", file);
  onProgress({ progress: 0, status: "uploading" });

  try {
    const { data } = await api.post(`/workspaces/${workspaceId}/documents/upload`, form, {
      onUploadProgress: (e) => {
        if (e.total) {
          const pct = Math.round((e.loaded / e.total) * 30);
          onProgress({ progress: pct, status: pct >= 30 ? "chunking" : "uploading" });
        }
      },
    });
    onProgress({ progress: 100, status: "done" });
    if (data.message && !data.document?.filename) {
      return { duplicate: true, document: null };
    }
    return {
      duplicate: false,
      document: {
        id: data.document.id,
        name: data.document.filename || file.name,
        size: file.size,
        version: 1,
        status: "done",
        uploadedAt: new Date().toISOString(),
      },
    };
  } catch (err) {
    onProgress({ progress: 100, status: "failed" });
    throw toError(err);
  }
}

export async function deleteDocument(workspaceId, docId) {
  try {
    await api.delete(`/workspaces/${workspaceId}/documents/${docId}`);
  } catch (err) {
    throw toError(err);
  }
}
