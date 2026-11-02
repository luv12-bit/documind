import { TrashIcon } from "../common/Icons";
import FileStatusBadge from "./FileStatusBadge";

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

const typeStyles = {
  PDF: "bg-rose-500/10 text-rose-600 dark:text-rose-300 border-rose-500/30",
  TXT: "bg-sky-500/10 text-sky-600 dark:text-sky-300 border-sky-500/30",
};

export default function DocumentRow({ doc, onDelete, canDelete = true }) {
  const ext = (doc.name.split(".").pop() || "").toUpperCase();
  const typeStyle = typeStyles[ext] || "bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/30";

  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-300 dark:border-slate-800 last:border-b-0 hover:bg-white/60 dark:hover:bg-slate-800/30 transition-colors">
      <div className="min-w-0 flex items-center gap-3">
        <span className={`shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-lg border text-[11px] font-bold ${typeStyle}`}>
          {ext.slice(0, 4) || "FILE"}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
            {doc.name}
            {doc.version > 1 && (
              <span className="ml-2 text-xs font-normal text-slate-400 dark:text-slate-500">v{doc.version}</span>
            )}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-500">
            {[doc.size != null ? formatSize(doc.size) : null, formatDate(doc.uploadedAt)].filter(Boolean).join(" · ")}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <FileStatusBadge status={doc.status} />
        {canDelete && (
          <button
            onClick={() => onDelete(doc)}
            aria-label={`Delete ${doc.name}`}
            title="Delete"
            className="p-2 rounded-lg text-slate-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <TrashIcon className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
