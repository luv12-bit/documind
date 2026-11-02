export default function UndoToast({ docName, onUndo }) {
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700
                     rounded-lg px-4 py-2.5 flex items-center gap-3 shadow-xl z-50">
      <span className="text-sm text-slate-800 dark:text-slate-200">Deleted "{docName}"</span>
      <button
        onClick={onUndo}
        className="text-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 font-medium transition-colors"
      >
        Undo
      </button>
    </div>
  );
}