const statusStyles = {
  uploading: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
  chunking: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  embedding: "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30",
  done: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  failed: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30",
};

const statusLabels = {
  uploading: "Uploading",
  chunking: "Chunking",
  embedding: "Embedding",
  done: "Done",
  failed: "Failed",
};

export default function FileStatusBadge({ status }) {
  const style = statusStyles[status] || statusStyles.done;
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border shrink-0 ${style}`}>
      {statusLabels[status] || status}
    </span>
  );
}