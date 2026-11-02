const toolStyles = {
  save_task: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
  send_notification: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
  create_summary_doc: "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30",
  flag_for_review: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  search_web: "bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30",
};

export default function ToolBadge({ tool }) {
  const style = toolStyles[tool] || "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30";
  return (
    <span className={`text-xs font-mono font-medium px-2 py-0.5 rounded-full border ${style}`}>
      {tool}
    </span>
  );
}