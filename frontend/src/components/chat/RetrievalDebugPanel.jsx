export default function RetrievalDebugPanel({ chunks, open, onClose, loading = false, hasAnswer = false }) {
  return (
    <aside
      className={`shrink-0 bg-slate-200/50 dark:bg-slate-900 border-l border-slate-300 dark:border-slate-800 overflow-hidden
                  transition-all duration-200 ${open ? "w-80" : "w-0"}`}
    >
      <div className="w-80 h-full flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-300 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Cited sources</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 text-sm">
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading ? (
            <div
              className="flex flex-col items-center gap-3 py-10 text-slate-500 dark:text-slate-400"
              role="status"
              aria-label="Loading sources"
            >
              <div className="flex items-center gap-1.5">
                <span className="typing-dot" />
                <span className="typing-dot" style={{ animationDelay: "0.15s" }} />
                <span className="typing-dot" style={{ animationDelay: "0.3s" }} />
              </div>
              <p className="text-xs">Finding sources...</p>
            </div>
          ) : !chunks || chunks.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {hasAnswer ? "No sources for this answer" : "No sources yet"}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {hasAnswer
                  ? "The assistant didn't cite any document for its last reply."
                  : "Ask a question and the documents used to answer it will appear here."}
              </p>
            </div>
          ) : (
            chunks.map((c) => (
              <div
                key={c.chunkId}
                className="bg-white/70 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700/60 rounded-lg p-3"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">{c.docName}</span>
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 shrink-0 ml-2 font-medium">
                    {c.similarityScore != null ? `${(c.similarityScore * 100).toFixed(0)}%` : ""}
                  </span>
                </div>
                {c.text && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3">{c.text}</p>
                )}
                {c.page && (
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Page {c.page}</p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </aside>
  );
}