import { useState, useEffect } from "react";

const chats = [
  {
    q: "What is the plan for week 2?",
    a: "Week 2 covers strings, 2D arrays and pointers.",
    src: "study_plan.pdf",
  },
  {
    q: "Which tools does the report use?",
    a: "The report uses Python, TensorFlow and Matplotlib for training and plots.",
    src: "project_report.pdf",
  },
  {
    q: "When is the Q3 budget review?",
    a: "The Q3 budget review is on 30 September, with notes due the day before.",
    src: "marketing_plan.pdf",
  },
  {
    q: "Save a task to follow up on this",
    a: "Done. I saved the task \"Follow up on Q3 budget review\" for you.",
    src: "save_task",
  },
];

// How long each stage stays on screen (ms).
const STAGE_MS = { user: 900, typing: 1500, answer: 3600, out: 450 };
const NEXT = { user: "typing", typing: "answer", answer: "out" };

function usePrefersReducedMotion() {
  const [reduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  return reduced;
}

export default function ChatPreview() {
  const reduced = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);
  const [stage, setStage] = useState(reduced ? "answer" : "user");

  useEffect(() => {
    if (reduced) return;
    const timer = setTimeout(() => {
      if (stage === "out") {
        setIndex((i) => (i + 1) % chats.length);
        setStage("user");
      } else {
        setStage(NEXT[stage]);
      }
    }, STAGE_MS[stage]);
    return () => clearTimeout(timer);
  }, [stage, reduced]);

  const chat = chats[index];
  const showAnswer = stage === "answer" || stage === "out";

  return (
    <div
      className="mt-10 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md p-4 max-w-md h-44 flex flex-col justify-center overflow-hidden"
      aria-hidden="true"
    >
      <div
        key={index}
        className="space-y-3 transition-opacity duration-500"
        style={{ opacity: stage === "out" ? 0 : 1 }}
      >
        <div className="flex justify-end chat-pop">
          <span className="rounded-2xl rounded-br-sm bg-indigo-600 px-3.5 py-2 text-sm">{chat.q}</span>
        </div>

        {stage === "typing" && (
          <div className="flex justify-start chat-pop">
            <div className="rounded-2xl rounded-bl-sm bg-slate-800/80 px-4 py-3 flex items-center gap-1.5">
              <span className="typing-dot" />
              <span className="typing-dot" style={{ animationDelay: "0.15s" }} />
              <span className="typing-dot" style={{ animationDelay: "0.3s" }} />
            </div>
          </div>
        )}

        {showAnswer && (
          <div className="flex justify-start chat-pop">
            <div className="rounded-2xl rounded-bl-sm bg-slate-800/80 px-3.5 py-2 text-sm text-slate-100">
              {chat.a}
              <div className="mt-2 pt-2 border-t border-slate-700/60">
                <span className="text-xs text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 rounded-full px-2 py-0.5">
                  {chat.src}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
