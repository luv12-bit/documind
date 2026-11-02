import Markdown from "./Markdown";
import { SparkleIcon } from "../common/Icons";

export default function MessageBubble({ message }) {
  const isUser = message.role === "user";
  const waiting = message.streaming && !message.content;

  return (
    <div className={`flex items-end gap-2.5 chat-pop ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && (
        <span
          aria-hidden="true"
          className="shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-sm"
        >
          <SparkleIcon className="w-4 h-4" />
        </span>
      )}

      <div
        className={`max-w-2xl rounded-2xl px-4 py-2.5 text-sm leading-relaxed
          ${isUser
            ? "bg-indigo-600 text-white rounded-br-sm shadow-sm"
            : "bg-white border border-slate-200 shadow-sm dark:border-slate-700/60 dark:shadow-none dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-sm"
          }`}
      >
        {waiting ? (
          <div className="flex items-center gap-1.5 py-1" role="status" aria-label="Assistant is thinking">
            <span className="typing-dot" />
            <span className="typing-dot" style={{ animationDelay: "0.15s" }} />
            <span className="typing-dot" style={{ animationDelay: "0.3s" }} />
          </div>
        ) : isUser ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : (
          <Markdown text={message.content} />
        )}

        {!message.streaming && message.citations?.length > 0 && (
          <div className="mt-2 pt-2 border-t border-slate-300 dark:border-slate-700/60 flex flex-wrap gap-1.5">
            {message.citations.map((c, i) => (
              <span
                key={i}
                className="text-xs text-indigo-700 dark:text-indigo-300 bg-indigo-500/10 border border-indigo-500/20
                           rounded-full px-2 py-0.5"
                title={c.snippet}
              >
                {c.docName}{c.page ? ` · p.${c.page}` : ""}
              </span>
            ))}
          </div>
        )}

        {!message.streaming && message.toolCalls?.length > 0 && (
          <div className="mt-2 pt-2 border-t border-slate-300 dark:border-slate-700/60 flex flex-wrap gap-1.5">
            {message.toolCalls.map((t, i) => (
              <span
                key={i}
                className="text-xs font-mono text-slate-600 dark:text-slate-300 bg-slate-500/10 border border-slate-500/20 rounded-full px-2 py-0.5"
                title={t.error || undefined}
              >
                {t.tool_name}: {t.status}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
