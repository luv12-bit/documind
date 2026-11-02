import { useState } from "react";
import ToolBadge from "./ToolBadge";
import StatusPill from "./StatusPill";

function formatTime(iso) {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ToolCallRow({ call }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border-b border-slate-300 dark:border-slate-800 last:border-b-0">
      <button
        onClick={() => setExpanded((e) => !e)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-100 dark:hover:bg-slate-800/40 transition-colors"
      >
        <svg
          className={`w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0 transition-transform ${
            expanded ? "rotate-90" : ""
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>

        <ToolBadge tool={call.tool} />
        <StatusPill status={call.status} />

        <span className="text-xs text-slate-500 ml-auto shrink-0">{call.latencyMs}ms</span>
        <span className="text-xs text-slate-400 dark:text-slate-600 shrink-0 w-32 text-right">
          {formatTime(call.timestamp)}
        </span>
      </button>

      {expanded && (
        <div className="px-4 pb-4 pl-10 space-y-3">
          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Arguments</p>
            <pre className="text-xs text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-3 overflow-x-auto">
              {JSON.stringify(call.args, null, 2)}
            </pre>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Result</p>
            <pre
              className={`text-xs bg-slate-100 dark:bg-slate-950 border rounded-lg p-3 overflow-x-auto ${
                call.status === "failed"
                  ? "text-red-600 dark:text-red-300 border-red-300 dark:border-red-900/50"
                  : "text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800"
              }`}
            >
              {JSON.stringify(call.result, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}