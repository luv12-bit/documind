import { useState } from "react";
import { useWorkspace } from "../../context/WorkspaceContext";
import RoleBadge from "./RoleBadge";
import { PlusIcon } from "../common/Icons";

export default function WorkspaceSwitcher({ onCreateClick }) {
  const { workspaces, activeWorkspace, switchWorkspace } = useWorkspace();
  const [open, setOpen] = useState(false);

  if (!activeWorkspace) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Switch workspace"
        className="w-full flex items-center justify-between gap-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700
                   rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700
                   focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
      >
        <span className="truncate font-medium">{activeWorkspace.name}</span>
        <svg className="w-4 h-4 text-slate-400 dark:text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute z-10 mt-2 w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl overflow-hidden">
          <ul className="max-h-60 overflow-y-auto overscroll-contain" role="listbox">
            {workspaces.map((ws) => (
              <li key={ws.id}>
                <button
                  onClick={() => {
                    switchWorkspace(ws.id);
                    setOpen(false);
                  }}
                  role="option"
                  aria-selected={ws.id === activeWorkspace.id}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-sm text-left
                              hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-indigo-500 transition-colors
                              ${ws.id === activeWorkspace.id ? "bg-slate-100 dark:bg-slate-800 font-medium" : ""}`}
                >
                  <span className="truncate text-slate-800 dark:text-slate-200">{ws.name}</span>
                  <RoleBadge role={ws.role} />
                </button>
              </li>
            ))}
          </ul>
          <button
            onClick={() => {
              setOpen(false);
              onCreateClick();
            }}
            className="w-full text-left px-3 py-2 text-sm text-indigo-600 dark:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-indigo-500 border-t border-slate-200 dark:border-slate-800 transition-colors font-medium"
          >
            <span className="inline-flex items-center gap-1.5"><PlusIcon />New workspace</span>
          </button>
        </div>
      )}
    </div>
  );
}