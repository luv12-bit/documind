const roleStyles = {
  Owner: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
  Editor: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  Viewer: "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30",
};

export default function RoleBadge({ role }) {
  const style = roleStyles[role] || roleStyles.Viewer;
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${style}`}>
      {role}
    </span>
  );
}