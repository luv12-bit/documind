export default function EmptyState({ icon: StateIcon, title, text }) {
  return (
    <div className="flex flex-col items-center justify-center text-center px-6 py-12">
      <span className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20">
        <StateIcon className="w-6 h-6" />
      </span>
      <p className="mt-4 text-sm font-medium text-slate-800 dark:text-slate-200">{title}</p>
      {text && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-sm">{text}</p>}
    </div>
  );
}
