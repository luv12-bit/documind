import { useState, useRef, useEffect } from "react";
import { useWorkspace } from "../../context/WorkspaceContext";
import RoleBadge from "./RoleBadge";
import DeleteWorkspaceModal from "./DeleteWorkspaceModal";
import { PencilIcon, CheckIcon, CloseIcon, TrashIcon } from "../common/Icons";

export default function WorkspaceTitle() {
  const { activeWorkspace, renameActiveWorkspace } = useWorkspace();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const inputRef = useRef(null);

  const isOwner = activeWorkspace?.role === "Owner";

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  // Leave edit mode if the user switches workspace mid-edit.
  const workspaceId = activeWorkspace?.id;
  useEffect(() => {
    setEditing(false);
    setError("");
  }, [workspaceId]);

  if (!activeWorkspace) return null;

  function startEdit() {
    setName(activeWorkspace.name);
    setError("");
    setEditing(true);
  }

  function cancel() {
    setEditing(false);
    setError("");
  }

  async function save() {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Name can't be empty");
      return;
    }
    if (trimmed === activeWorkspace.name) {
      cancel();
      return;
    }
    setSaving(true);
    setError("");
    try {
      await renameActiveWorkspace(trimmed);
      setEditing(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
            if (e.key === "Escape") cancel();
          }}
          maxLength={100}
          aria-label="Workspace name"
          disabled={saving}
          className="w-56 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white px-2.5 py-1 text-sm font-semibold
                     focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button
          onClick={save}
          disabled={saving}
          aria-label="Save name"
          className="p-1.5 rounded-md text-emerald-600 dark:text-emerald-400 hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
        >
          <CheckIcon />
        </button>
        <button
          onClick={cancel}
          disabled={saving}
          aria-label="Cancel rename"
          className="p-1.5 rounded-md text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
        >
          <CloseIcon />
        </button>
        {error && <span role="alert" className="text-xs text-red-500">{error}</span>}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 min-w-0">
      <h1 className="text-slate-900 dark:text-white font-semibold truncate">{activeWorkspace.name}</h1>
      <RoleBadge role={activeWorkspace.role} />
      {isOwner && (
        <button
          onClick={startEdit}
          aria-label="Rename workspace"
          title="Rename workspace"
          className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
        >
          <PencilIcon />
        </button>
      )}
      {isOwner && (
        <button
          onClick={() => setConfirmDelete(true)}
          aria-label="Delete workspace"
          title="Delete workspace"
          className="p-1.5 rounded-md text-slate-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors"
        >
          <TrashIcon />
        </button>
      )}
      {confirmDelete && (
        <DeleteWorkspaceModal workspace={activeWorkspace} onClose={() => setConfirmDelete(false)} />
      )}
    </div>
  );
}
