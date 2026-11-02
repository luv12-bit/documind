import { useState, useEffect } from "react";
import ToolCallRow from "../components/toolcalls/ToolCallRow";
import ToolCallFilters from "../components/toolcalls/ToolCallFilters";
import { getToolCalls } from "../services/toolCallService";
import { useWorkspace } from "../context/WorkspaceContext";
import PageHeader from "../components/common/PageHeader";
import EmptyState from "../components/common/EmptyState";
import { ToolIcon, ListIcon, CheckCircleIcon, AlertIcon, ClockIcon } from "../components/common/Icons";

export default function ToolCallLogPage() {
  const [calls, setCalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const { activeWorkspace } = useWorkspace();
  const workspaceId = activeWorkspace?.id;

  useEffect(() => {
    if (!workspaceId) {
      setCalls([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError("");
    getToolCalls(workspaceId)
      .then((data) => !cancelled && setCalls(data))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [workspaceId]);

  const filteredCalls =
    filter === "all"
      ? calls
      : filter === "failed"
        ? calls.filter((c) => c.status !== "success")
        : calls.filter((c) => c.status === filter);

  const total = calls.length;
  const succeeded = calls.filter((c) => c.status === "success").length;
  const failed = total - succeeded;
  const latencies = calls.map((c) => c.latencyMs).filter((n) => typeof n === "number");
  const avgLatency = latencies.length
    ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
    : null;

  const stats = [
    { label: "Total calls", value: total, icon: ListIcon, tone: "text-indigo-600 dark:text-indigo-300 bg-indigo-500/10 border-indigo-500/20" },
    { label: "Succeeded", value: succeeded, icon: CheckCircleIcon, tone: "text-emerald-600 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20" },
    { label: "Failed", value: failed, icon: AlertIcon, tone: "text-red-600 dark:text-red-300 bg-red-500/10 border-red-500/20" },
    { label: "Avg latency", value: avgLatency != null ? `${avgLatency} ms` : "-", icon: ClockIcon, tone: "text-amber-600 dark:text-amber-300 bg-amber-500/10 border-amber-500/20" },
  ];

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-6 py-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <PageHeader
          title="Tool-call log"
          subtitle="Every action the assistant took in this workspace, with its inputs, result and timing."
        >
          <ToolCallFilters active={filter} onChange={setFilter} />
        </PageHeader>

        <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
          {stats.map(({ label, value, icon: StatIcon, tone }) => (
            <div
              key={label}
              className="rounded-2xl border border-slate-300 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 px-4 py-3.5 shadow-sm dark:shadow-none"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
                <span className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border ${tone}`}>
                  <StatIcon className="w-4 h-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">{loading ? "..." : value}</p>
            </div>
          ))}
        </div>

        <div className="bg-white/60 dark:bg-slate-900/40 border border-slate-300 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm dark:shadow-none">
          {loading ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 px-4 py-10 text-center">Loading tool calls...</p>
          ) : error ? (
            <p className="text-sm text-red-500 px-4 py-10 text-center">{error}</p>
          ) : filteredCalls.length === 0 ? (
            <EmptyState
              icon={ToolIcon}
              title={total === 0 ? "No tool calls yet" : "No tool calls match this filter"}
              text={
                total === 0
                  ? "Ask the assistant to take an action in Chat, for example \"Save a task to follow up on this\", and it will be logged here."
                  : "Try a different filter."
              }
            />
          ) : (
            filteredCalls.map((call) => <ToolCallRow key={call.id} call={call} />)
          )}
        </div>
      </div>
    </div>
  );
}
