import { createContext, useContext, useState, useEffect } from "react";
import { getWorkspaces, renameWorkspace, deleteWorkspace } from "../services/workspaceService";
import { useAuth } from "./AuthContext";

const WorkspaceContext = createContext(null);

export function WorkspaceProvider({ children }) {
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspace, setActiveWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const userId = user?.id;

  useEffect(() => {
    if (!userId) {
      setWorkspaces([]);
      setActiveWorkspace(null);
      setLoading(false);
      return;
    }
    loadWorkspaces();
  }, [userId]);

  async function loadWorkspaces() {
    setLoading(true);
    try {
      const data = await getWorkspaces();
      setWorkspaces(data);
      const savedId = localStorage.getItem("activeWorkspaceId");
      const found = data.find((w) => w.id === savedId);
      setActiveWorkspace(found || data[0] || null);
    } catch (err) {
      console.error("Failed to load workspaces:", err.message);
      setWorkspaces([]);
      setActiveWorkspace(null);
    } finally {
      setLoading(false);
    }
  }

  function switchWorkspace(workspaceId) {
    const found = workspaces.find((w) => w.id === workspaceId);
    if (found) {
      setActiveWorkspace(found);
      localStorage.setItem("activeWorkspaceId", found.id);
    }
  }

  function addWorkspace(workspace) {
    setWorkspaces((prev) => [workspace, ...prev]);
    setActiveWorkspace(workspace);
    localStorage.setItem("activeWorkspaceId", workspace.id);
  }

  async function renameActiveWorkspace(name) {
    if (!activeWorkspace) return;
    const { id, name: saved } = await renameWorkspace(activeWorkspace.id, name);
    setWorkspaces((prev) => prev.map((w) => (w.id === id ? { ...w, name: saved } : w)));
    setActiveWorkspace((prev) => (prev && prev.id === id ? { ...prev, name: saved } : prev));
  }

  async function deleteWorkspaceById(id) {
    await deleteWorkspace(id);
    const remaining = workspaces.filter((w) => w.id !== id);
    setWorkspaces(remaining);
    if (activeWorkspace?.id === id) {
      const next = remaining[0] || null;
      setActiveWorkspace(next);
      if (next) localStorage.setItem("activeWorkspaceId", next.id);
      else localStorage.removeItem("activeWorkspaceId");
    }
  }

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces,
        activeWorkspace,
        loading,
        switchWorkspace,
        addWorkspace,
        renameActiveWorkspace,
        deleteWorkspaceById,
        reloadWorkspaces: loadWorkspaces,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  return useContext(WorkspaceContext);
}