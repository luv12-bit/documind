export default function Logo({ size = "default", light = false }) {
  const sizes = {
    small: { icon: 28, text: "text-lg" },
    default: { icon: 36, text: "text-xl" },
    large: { icon: 48, text: "text-2xl" },
  };
  const { icon, text } = sizes[size] || sizes.default;

  return (
    <div className="flex items-center gap-2.5 hover:animate-pulse">
      <svg width={icon} height={icon} viewBox="0 0 40 40" fill="none">
        <rect width="40" height="40" rx="10" className={light ? "fill-white/15" : "fill-indigo-600"} />
        <path
          d="M12 14a2 2 0 012-2h9l5 5v11a2 2 0 01-2 2H14a2 2 0 01-2-2V14z"
          className={light ? "fill-white/90" : "fill-white"}
        />
        <path
          d="M23 12v4a1 1 0 001 1h4"
          className={light ? "stroke-indigo-600" : "stroke-indigo-600"}
          strokeWidth="1.5"
        />
        <circle cx="24" cy="27" r="5.5" className={light ? "fill-indigo-300" : "fill-indigo-500"} />
        <path
          d="M22 27l1.4 1.4L26.5 25"
          stroke="white"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

    </div>
  );
}