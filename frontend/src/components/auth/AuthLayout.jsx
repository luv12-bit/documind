import { Link } from "react-router-dom";
import AnimatedBackground from "../common/AnimatedBackground";
import Logo from "../common/Logo";
import ChatPreview from "./ChatPreview";
import { ChatIcon, QuoteIcon, LockIcon } from "../common/Icons";

const points = [
  { icon: ChatIcon, title: "Chat with your files", text: "Ask questions and get answers from your own documents." },
  { icon: QuoteIcon, title: "Cited answers", text: "Every reply links back to the source it came from." },
  { icon: LockIcon, title: "Private workspaces", text: "Separate documents and roles for every project." },
];

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen relative flex">
      <AnimatedBackground />

      {/* brand panel (large screens) */}
      <section className="relative z-10 hidden lg:flex flex-1 flex-col justify-between p-12 xl:p-16 text-white">
        <Link to="/" className="flex items-center gap-2.5 w-fit focus:outline-none focus:ring-2 focus:ring-indigo-400 rounded-lg">
          <Logo size="small" />
          <span className="text-lg font-semibold tracking-tight">DocuMind</span>
        </Link>

        <div className="max-w-lg">
          <h2 className="text-4xl xl:text-5xl font-bold tracking-tight leading-tight">
            Turn your documents into{" "}
            <span className="text-indigo-400">answers</span>
          </h2>
          <p className="mt-4 text-slate-300 text-base">
            Upload PDFs and text files, then chat with them. Get grounded replies with sources you can check.
          </p>

          <ul className="mt-8 space-y-5">
            {points.map(({ icon: PointIcon, title, text }) => (
              <li key={title} className="flex items-start gap-3.5">
                <span className="shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-xl bg-indigo-600/30 border border-indigo-400/20 text-indigo-300">
                  <PointIcon className="w-5 h-5" />
                </span>
                <div>
                  <p className="font-medium">{title}</p>
                  <p className="text-sm text-slate-400">{text}</p>
                </div>
              </li>
            ))}
          </ul>

          <ChatPreview />
        </div>

        <p className="text-xs text-slate-500">DocuMind - chat with your documents.</p>
      </section>

      {/* form column */}
      <section className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-10 lg:max-w-xl xl:max-w-2xl lg:border-l lg:border-white/10">
        <Link to="/" className="lg:hidden flex items-center gap-2.5 mb-6 text-white focus:outline-none focus:ring-2 focus:ring-indigo-400 rounded-lg">
          <Logo size="small" />
          <span className="text-lg font-semibold tracking-tight">DocuMind</span>
        </Link>
        <div className="w-full max-w-sm">{children}</div>
      </section>
    </div>
  );
}
