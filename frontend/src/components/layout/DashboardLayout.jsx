import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useWorkspace } from "../../context/WorkspaceContext";
import WorkspaceSwitcher from "../workspace/WorkspaceSwitcher";
import CreateWorkspaceModal from "../workspace/CreateWorkspaceModal";
import WorkspaceTitle from "../workspace/WorkspaceTitle";
import Avatar from "../common/Avatar";
import { ChatIcon, DocumentIcon, ToolIcon, LogoutIcon, PlusIcon } from "../common/Icons";
import ThemeToggle from "./ThemeToggle";

export default function DashboardLayout() {
  const { user, logoutUser } = useAuth();
  const { activeWorkspace, loading } = useWorkspace();
  const [showModal, setShowModal] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-950 text-slate-500 dark:text-slate-400 text-sm">
        Loading workspaces...
      </div>
    );
  }

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-2.5 px-3 py-2 text-sm rounded-lg transition-colors ${
      isActive
        ? "text-slate-900 dark:text-slate-200 bg-white shadow-sm dark:shadow-none dark:bg-slate-800"
        : "text-slate-500 dark:text-slate-400 hover:bg-slate-300/50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200"
    }`;

  return (
    <div className="h-screen overflow-hidden flex bg-slate-100 dark:bg-slate-950">
      <aside className="w-64 shrink-0 overflow-y-auto bg-slate-200/60 dark:bg-slate-900 border-r border-slate-300 dark:border-slate-800 p-4 flex flex-col gap-4">
        <WorkspaceSwitcher onCreateClick={() => setShowModal(true)} />
        {!activeWorkspace && (
          <button
            onClick={() => setShowModal(true)}
            className="w-full px-3 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors"
          >
            <span className="inline-flex items-center justify-center gap-1.5"><PlusIcon />Create your first workspace</span>
          </button>
        )}

        <nav className="flex flex-col gap-1 mt-2">
          <NavLink to="/dashboard/chat" className={navLinkClass}><ChatIcon className="w-[18px] h-[18px]" />Chat</NavLink>
          <NavLink to="/dashboard/documents" className={navLinkClass}><DocumentIcon className="w-[18px] h-[18px]" />Documents</NavLink>
          <NavLink to="/dashboard/tools" className={navLinkClass}><ToolIcon className="w-[18px] h-[18px]" />Tool-call log</NavLink>
        </nav>

        <div className="mt-auto flex items-center justify-between pt-4 border-t border-slate-300 dark:border-slate-800">
          <Avatar name={user?.name} title={user?.email ? `${user.name} (${user.email})` : user?.name} />
          <button
            onClick={logoutUser}
            className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-red-500 dark:hover:text-red-400 px-2 py-1.5 rounded-md hover:bg-slate-300/50 dark:hover:bg-slate-800 transition-colors"
          >
            <LogoutIcon />
            Log out
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
        <header className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-slate-300 dark:border-slate-800">
          <WorkspaceTitle />
          <ThemeToggle />
        </header>

        {activeWorkspace ? (
          <Outlet />
        ) : (
          <div className="flex-1 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400 px-6 text-center">
            Create a workspace from the sidebar to upload documents and chat.
          </div>
        )}
      </main>

      {showModal && <CreateWorkspaceModal onClose={() => setShowModal(false)} />}
    </div>
  );
}