import FileStatusBadge from "./FileStatusBadge";

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function UploadProgressItem({ upload, onRetry }) {
  const isFailed = upload.status === "failed";

  return (
    <div className="bg-white/70 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700/60 rounded-lg px-4 py-3">
      <div className="flex items-center justify-between gap-3 mb-2">
        <span className="text-sm text-slate-700 dark:text-slate-200 truncate">{upload.name}</span>
        <FileStatusBadge status={upload.status} />
      </div>

      <div className="flex items-center gap-3">
        <div className="flex-1 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-200 ${
              isFailed ? "bg-red-500" : "bg-indigo-500"
            }`}
            style={{ width: `${upload.progress}%` }}
          />
        </div>
        <span className="text-xs text-slate-500 w-20 text-right shrink-0">
          {formatSize(upload.size)}
        </span>
      </div>

      {isFailed && (
        <button
          onClick={() => onRetry(upload)}
          className="mt-2 text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 transition-colors"
        >
          Retry upload
        </button>
      )}
    </div>
  );
}