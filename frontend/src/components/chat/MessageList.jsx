import { useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble";
import { SparkleIcon } from "../common/Icons";

const suggestions = [
  "Summarize my documents",
  "What are the key points?",
  "List any important dates or deadlines",
  "Save a task to follow up on this",
];

export default function MessageList({ messages, workspaceName, onSuggestion, disabled, loading }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (loading) {
    return (
      <div
        className="flex-1 min-h-0 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400"
        role="status"
        aria-label="Loading conversation"
      >
        <div className="flex items-center gap-1.5">
          <span className="typing-dot" />
          <span className="typing-dot" style={{ animationDelay: "0.15s" }} />
          <span className="typing-dot" style={{ animationDelay: "0.3s" }} />
        </div>
        <p className="text-xs">Loading conversation...</p>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col items-center justify-center px-6 text-center">
        <span className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/30">
          <SparkleIcon className="w-7 h-7" />
        </span>
        <h2 className="mt-5 text-xl font-semibold text-slate-900 dark:text-white">
          Ask anything about {workspaceName ? <span className="text-indigo-600 dark:text-indigo-400">{workspaceName}</span> : "your documents"}
        </h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 max-w-md">
          Answers come only from the documents in this workspace, with sources you can check.
        </p>

        <div className="mt-6 grid gap-2 sm:grid-cols-2 w-full max-w-xl">
          {suggestions.map((s) => (
            <button
              key={s}
              onClick={() => onSuggestion?.(s)}
              disabled={disabled}
              className="text-left text-sm px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/70 dark:bg-slate-900/60
                         text-slate-700 dark:text-slate-300 hover:border-indigo-400 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white
                         disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {s}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div aria-live="polite" aria-atomic="false" className="flex-1 min-h-0 overflow-y-auto px-6 py-6 space-y-5">
      {messages.map((m) => (
        <MessageBubble key={m.id} message={m} />
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
