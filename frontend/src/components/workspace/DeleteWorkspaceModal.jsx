import { useState, useEffect } from "react";
import { useWorkspace } from "../../context/WorkspaceContext";
import { AlertIcon } from "../common/Icons";

export default function DeleteWorkspaceModal({ workspace, onClose }) {
  const { deleteWorkspaceById } = useWorkspace();
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === "Escape" && !loading) onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, loading]);

  const matches = typed.trim() === workspace.name;

  async function handleDelete(e) {
    e.preventDefault();
    if (!matches) return;
    setLoading(true);
    setError("");
    try {
      await deleteWorkspaceById(workspace.id);
      onClose();
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black/60 flex items-center justify-center px-4 z-50"
      onClick={() => !loading && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-workspace-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xl"
      >
        <div className="flex items-start gap-3">
          <span className="shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20">
            <AlertIcon className="w-5 h-5" />
          </span>
          <div>
            <h3 id="delete-workspace-title" className="text-lg font-semibold text-slate-900 dark:text-white">
              Delete workspace
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              This permanently deletes <strong className="text-slate-900 dark:text-white">{workspace.name}</strong>,
              including all its documents, chat history and tool-call log. This can't be undone.
            </p>
          </div>
        </div>

        {error && (
          <div role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        <form onSubmit={handleDelete} className="mt-5 space-y-4">
          <div>
            <label htmlFor="confirm-workspace-name" className="block text-sm text-slate-600 dark:text-slate-400 mb-1.5">
              Type <span className="font-mono text-slate-900 dark:text-white">{workspace.name}</span> to confirm
            </label>
            <input
              id="confirm-workspace-name"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoFocus
              autoComplete="off"
              disabled={loading}
              className="w-full rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white px-3 py-2 text-sm
                         focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!matches || loading}
              className="px-4 py-2 text-sm font-medium bg-red-600 hover:bg-red-500 disabled:bg-red-300 dark:disabled:bg-red-900/60 disabled:cursor-not-allowed text-white rounded-lg
                         focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 transition-colors"
            >
              {loading ? "Deleting..." : "Delete workspace"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
