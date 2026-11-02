import { useState, useRef, useEffect } from "react";
import { SendIcon, StopIcon } from "../common/Icons";

export default function ChatInput({ onSend, isStreaming, onStop, onRegenerate, canRegenerate }) {
  const [text, setText] = useState("");
  const textareaRef = useRef(null);

  // Grow with the content, up to a limit.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [text]);

  function handleSubmit(e) {
    e.preventDefault();
    if (!text.trim() || isStreaming) return;
    onSend(text.trim());
    setText("");
  }

  return (
    <div className="shrink-0 px-6 pb-5 pt-3">
      <div className="max-w-3xl mx-auto">
        {canRegenerate && !isStreaming && (
          <div className="mb-2">
            <button
              onClick={onRegenerate}
              className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 transition-colors"
            >
              ↻ Regenerate response
            </button>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="flex items-end gap-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm px-3 py-2
                     focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-transparent transition-shadow"
        >
          <label htmlFor="chat-input" className="sr-only">Ask a question about your documents</label>
          <textarea
            id="chat-input"
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder="Ask a question about your documents..."
            rows={1}
            className="flex-1 resize-none bg-transparent text-slate-900 dark:text-white px-1 py-1.5 text-sm
                       focus:outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500"
          />

          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop generating response"
              className="shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-xl bg-slate-300 dark:bg-slate-700 hover:bg-slate-400 dark:hover:bg-slate-600
                         text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
            >
              <StopIcon className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!text.trim()}
              aria-label="Send message"
              className="shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-500
                         disabled:bg-indigo-300 dark:disabled:bg-indigo-900 disabled:cursor-not-allowed text-white
                         focus:outline-none focus:ring-2 focus:ring-indigo-400 transition-colors"
            >
              <SendIcon className="w-4 h-4" />
            </button>
          )}
        </form>
        <p className="mt-2 text-center text-[11px] text-slate-400 dark:text-slate-500">
          Enter to send, Shift+Enter for a new line
        </p>
      </div>
    </div>
  );
}
