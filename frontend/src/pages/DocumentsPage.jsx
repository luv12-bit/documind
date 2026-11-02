import { useState, useEffect, useRef } from "react";
import DropZone from "../components/documents/DropZone";
import UploadProgressItem from "../components/documents/UploadProgressItem";
import DocumentRow from "../components/documents/DocumentRow";
import UndoToast from "../components/documents/UndoToast";
import {
  getDocuments,
  uploadDocument,
  deleteDocument,
} from "../services/documentService";
import { useWorkspace } from "../context/WorkspaceContext";
import PageHeader from "../components/common/PageHeader";
import EmptyState from "../components/common/EmptyState";
import { DocumentIcon } from "../components/common/Icons";

let uploadIdCounter = 1;
const UNDO_WINDOW_MS = 5000;

export default function DocumentsPage() {
  const { activeWorkspace } = useWorkspace();
  const workspaceId = activeWorkspace?.id;
  const role = activeWorkspace?.role;
  const canUpload = role === "Owner" || role === "Editor";
  const canDelete = role === "Owner";

  const [documents, setDocuments] = useState([]);
  const [uploads, setUploads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);
  const undoTimerRef = useRef(null);
  const pendingRef = useRef(null); // { doc, workspaceId } awaiting the real DELETE
  const workspaceRef = useRef(workspaceId);
  workspaceRef.current = workspaceId;

  function refresh(wsId) {
    return getDocuments(wsId)
      .then((docs) => {
        if (workspaceRef.current === wsId) setDocuments(docs);
      })
      .catch((err) => setError(err.message));
  }

  async function commitPendingDelete() {
    const p = pendingRef.current;
    if (!p) return;
    pendingRef.current = null;
    clearTimeout(undoTimerRef.current);
    setPendingDelete(null);
    try {
      await deleteDocument(p.workspaceId, p.doc.id);
    } catch (err) {
      setError(`Failed to delete ${p.doc.name}: ${err.message}`);
      refresh(p.workspaceId);
    }
  }

  useEffect(() => {
    setDocuments([]);
    setUploads([]);
    setError("");
    if (!workspaceId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getDocuments(workspaceId)
      .then((docs) => !cancelled && setDocuments(docs))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
      commitPendingDelete(); // switching workspace / leaving the page finalises a pending delete
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId]);

  function handleFilesSelected(files) {
    files.forEach((file) => startUpload(file));
  }

  function startUpload(file) {
    const uploadId = "u" + uploadIdCounter++;
    const uploadWorkspace = workspaceId;
    setUploads((prev) => [
      ...prev,
      { id: uploadId, name: file.name, size: file.size, progress: 0, status: "uploading", file },
    ]);

    uploadDocument(uploadWorkspace, file, ({ progress, status }) => {
      setUploads((prev) =>
        prev.map((u) => (u.id === uploadId ? { ...u, progress, status } : u))
      );
    })
      .then(() => {
        setTimeout(() => {
          setUploads((prev) => prev.filter((u) => u.id !== uploadId));
          refresh(uploadWorkspace);
        }, 600); // brief pause so "Done" is visible before it disappears
      })
      .catch((err) => {
        // status already set to "failed" via onProgress; leave it visible for retry
        setError(`${file.name}: ${err.message}`);
      });
  }

  function handleRetry(upload) {
    setUploads((prev) => prev.filter((u) => u.id !== upload.id));
    setError("");
    startUpload(upload.file);
  }

  async function handleDelete(doc) {
    await commitPendingDelete(); // only one undoable delete at a time
    setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
    pendingRef.current = { doc, workspaceId };
    setPendingDelete(doc);
    // The real DELETE is sent once the undo window closes.
    undoTimerRef.current = setTimeout(commitPendingDelete, UNDO_WINDOW_MS);
  }

  function handleUndo() {
    const p = pendingRef.current;
    if (!p) return;
    pendingRef.current = null;
    clearTimeout(undoTimerRef.current);
    setDocuments((prev) => [p.doc, ...prev]);
    setPendingDelete(null);
  }

  const readyCount = documents.filter((d) => d.status === "done").length;

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-6 py-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <PageHeader
          title="Documents"
          subtitle="Files uploaded here are indexed and used to answer questions in this workspace."
        >
          {!loading && (
            <span className="text-xs font-medium px-3 py-1.5 rounded-full border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 bg-white/60 dark:bg-slate-900/40">
              {documents.length} {documents.length === 1 ? "document" : "documents"}
              {documents.length > 0 && readyCount !== documents.length ? ` · ${readyCount} ready` : ""}
            </span>
          )}
        </PageHeader>

        {error && (
          <div role="alert" className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        {canUpload ? (
          <DropZone onFilesSelected={handleFilesSelected} />
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400 rounded-xl border border-slate-300 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 px-4 py-3">
            Your role ({role}) can't upload documents in this workspace.
          </p>
        )}

        {uploads.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide">
              Uploading
            </h3>
            {uploads.map((u) => (
              <UploadProgressItem key={u.id} upload={u} onRetry={handleRetry} />
            ))}
          </div>
        )}

        <div>
          <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-2">
            Your files
          </h3>
          <div className="bg-white/60 dark:bg-slate-900/40 border border-slate-300 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm dark:shadow-none">
            {loading ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 px-4 py-10 text-center">Loading documents...</p>
            ) : documents.length === 0 ? (
              <EmptyState
                icon={DocumentIcon}
                title="No documents yet"
                text="Upload a PDF or TXT file above and it will show up here once it has been indexed."
              />
            ) : (
              documents.map((doc) => (
                <DocumentRow key={doc.id} doc={doc} onDelete={handleDelete} canDelete={canDelete} />
              ))
            )}
          </div>
        </div>
      </div>

      {pendingDelete && <UndoToast docName={pendingDelete.name} onUndo={handleUndo} />}
    </div>
  );
}
