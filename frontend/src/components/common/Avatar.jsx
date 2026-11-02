const COLORS = [
  "bg-indigo-600",
  "bg-emerald-600",
  "bg-sky-600",
  "bg-rose-600",
  "bg-amber-600",
  "bg-purple-600",
  "bg-teal-600",
];

function initialsOf(name) {
  const parts = (name || "?").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const letters = parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0];
  return letters.toUpperCase();
}

export default function Avatar({ name, title, size = "w-9 h-9", textSize = "text-sm" }) {
  const key = name || "?";
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  const color = COLORS[hash % COLORS.length];

  return (
    <span
      title={title || name}
      className={`${size} ${textSize} ${color} shrink-0 inline-flex items-center justify-center rounded-full text-white font-semibold select-none`}
    >
      {initialsOf(name)}
    </span>
  );
}
