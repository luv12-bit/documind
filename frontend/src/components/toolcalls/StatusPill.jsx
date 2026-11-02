export default function StatusPill({ status }) {
  const isSuccess = status === "success";
  return (
    <span
      className={`text-xs font-medium px-2 py-0.5 rounded-full border shrink-0 ${
        isSuccess
          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
          : "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30"
      }`}
    >
      {isSuccess ? "Success" : "Failed"}
    </span>
  );
}