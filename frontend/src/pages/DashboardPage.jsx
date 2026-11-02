import { useState, useRef, useEffect } from "react";
import MessageList from "../components/chat/MessageList";
import ChatInput from "../components/chat/ChatInput";
import RetrievalDebugPanel from "../components/chat/RetrievalDebugPanel";
import { sendMessage, getChatHistory } from "../services/chatService";
import { useWorkspace } from "../context/WorkspaceContext";

let idCounter = 1;
function nextId() {
  return "m" + idCounter++;
}

export default function DashboardPage() {
  const { activeWorkspace } = useWorkspace();
  const workspaceId = activeWorkspace?.id;
  const [messages, setMessages] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [debugOpen, setDebugOpen] = useState(true);
  const [chunks, setChunks] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const abortRef = useRef(null);
  const lastUserMessageRef = useRef(null);
  const workspaceRef = useRef(workspaceId);
  workspaceRef.current = workspaceId;

  // Load the saved conversation whenever the active workspace changes.
  useEffect(() => {
    abortRef.current?.abort();
    setMessages([]);
    setChunks([]);
    setIsStreaming(false);
    lastUserMessageRef.current = null;
    if (!workspaceId) {
      setHistoryLoading(false);
      return;
    }

    let cancelled = false;
    setHistoryLoading(true);
    getChatHistory(workspaceId)
      .then((history) => {
        if (cancelled) return;
        setMessages(history);
        const lastAssistant = [...history].reverse().find((m) => m.role === "assistant");
        setChunks(lastAssistant?.chunks ?? []);
        const lastUser = [...history].reverse().find((m) => m.role === "user");
        lastUserMessageRef.current = lastUser?.content ?? null;
      })
      .catch((err) => console.error("Failed to load chat history:", err.message))
      .finally(() => {
        if (!cancelled) setHistoryLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [workspaceId]);

  async function runAssistantTurn(userText) {
    if (!workspaceId) return;
    lastUserMessageRef.current = userText;

    const assistantId = nextId();
    setMessages((prev) => [
      ...prev,
      { id: assistantId, role: "assistant", content: "", streaming: true },
    ]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;
    const requestWorkspace = workspaceId;

    try {
      const final = await sendMessage(requestWorkspace, userText, controller.signal);
      if (workspaceRef.current !== requestWorkspace) return;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: final.content,
                streaming: false,
                citations: final.citations,
                toolCalls: final.toolCalls,
              }
            : m
        )
      );
      setChunks(final.chunks);
    } catch (err) {
      if (workspaceRef.current !== requestWorkspace) return;
      if (err.code === "ERR_CANCELED") {
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: `Error: ${err.message}`, streaming: false }
              : m
          )
        );
      }
    } finally {
      if (workspaceRef.current === requestWorkspace) setIsStreaming(false);
    }
  }

  function handleSend(text) {
    setMessages((prev) => [...prev, { id: nextId(), role: "user", content: text }]);
    runAssistantTurn(text);
  }

  function handleStop() {
    abortRef.current?.abort();
  }

  function handleRegenerate() {
    if (!lastUserMessageRef.current) return;
    setMessages((prev) => {
      const lastAssistantIdx = [...prev].reverse().findIndex((m) => m.role === "assistant");
      if (lastAssistantIdx === -1) return prev;
      const idxToRemove = prev.length - 1 - lastAssistantIdx;
      return prev.filter((_, i) => i !== idxToRemove);
    });
    runAssistantTurn(lastUserMessageRef.current);
  }

  const canRegenerate = messages.some((m) => m.role === "assistant") && !isStreaming;

  return (
    <div className="flex-1 min-h-0 flex overflow-hidden relative bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.12),transparent_60%)]">
      <div className="flex-1 min-h-0 flex flex-col min-w-0">
        <MessageList
          messages={messages}
          workspaceName={activeWorkspace?.name}
          loading={historyLoading}
          onSuggestion={handleSend}
          disabled={isStreaming}
        />
        <ChatInput
          onSend={handleSend}
          isStreaming={isStreaming}
          onStop={handleStop}
          onRegenerate={handleRegenerate}
          canRegenerate={canRegenerate}
        />
      </div>

      {!debugOpen && (
        <button
          onClick={() => setDebugOpen(true)}
          className="absolute top-4 right-4 text-xs px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors shadow-sm z-10"
        >
          View debug info
        </button>
      )}

      <RetrievalDebugPanel
        chunks={chunks}
        loading={historyLoading || isStreaming}
        hasAnswer={messages.some((m) => m.role === "assistant" && !m.streaming)}
        open={debugOpen}
        onClose={() => setDebugOpen(false)}
      />
    </div>
  );
}