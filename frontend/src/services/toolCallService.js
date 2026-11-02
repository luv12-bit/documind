import { api, toError } from "./api";

export async function getToolCalls(workspaceId) {
  try {
    const { data } = await api.get(`/workspaces/${workspaceId}/tools/log`);
    return data.toolCalls.map((t) => ({
      id: t.id,
      tool: t.tool_name,
      args: t.arguments,
      result: t.result ?? (t.error_message ? { error: t.error_message } : null),
      status: t.status,
      latencyMs: t.latency_ms,
      timestamp: t.created_at,
    }));
  } catch (err) {
    throw toError(err);
  }
}
