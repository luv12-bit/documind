import { api, toError } from "./api";

function capitalize(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

function mapWorkspace(w, role) {
  return {
    id: w.id,
    name: w.name,
    role: capitalize(role ?? w.role),
    createdAt: w.created_at,
  };
}

export async function getWorkspaces() {
  try {
    const { data } = await api.get("/workspaces");
    return data.workspaces.map((w) => mapWorkspace(w));
  } catch (err) {
    throw toError(err);
  }
}

export async function createWorkspace(name) {
  if (!name || !name.trim()) throw new Error("Workspace name is required");
  try {
    const { data } = await api.post("/workspaces", { name: name.trim() });
    return mapWorkspace(data.workspace, "owner");
  } catch (err) {
    throw toError(err);
  }
}

export async function renameWorkspace(workspaceId, name) {
  if (!name || !name.trim()) throw new Error("Workspace name is required");
  try {
    const { data } = await api.patch(`/workspaces/${workspaceId}`, { name: name.trim() });
    return { id: data.workspace.id, name: data.workspace.name };
  } catch (err) {
    throw toError(err);
  }
}

export async function deleteWorkspace(workspaceId) {
  try {
    await api.delete(`/workspaces/${workspaceId}`);
  } catch (err) {
    throw toError(err);
  }
}
