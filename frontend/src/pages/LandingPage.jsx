import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Scene3D from '../components/common/Scene3D';
import Logo from '../components/common/Logo';
import { ChatIcon, QuoteIcon, LockIcon, ToolIcon, DocumentIcon } from '../components/common/Icons';

const words = ['thinking', 'ideas', 'workflows', 'documents', 'focus'];

const features = [
  {
    icon: ChatIcon,
    title: 'Chat with your documents',
    text: 'Ask questions in plain language and get answers drawn only from the files in your workspace.',
  },
  {
    icon: QuoteIcon,
    title: 'Answers with sources',
    text: 'Every reply points back to the document it came from, so you can check it instead of guessing.',
  },
  {
    icon: LockIcon,
    title: 'Private workspaces',
    text: 'Keep projects separate. Each workspace has its own documents, chat history and roles.',
  },
  {
    icon: ToolIcon,
    title: 'Actions you can audit',
    text: 'Ask the assistant to save a task or send a notification, then review every call in the tool log.',
  },
];

const steps = [
  { n: '1', title: 'Create a workspace', text: 'Start a space for a project, a class or a team.' },
  { n: '2', title: 'Upload your files', text: 'Drop in PDF or TXT files. They are split up and indexed for search.' },
  { n: '3', title: 'Ask anything', text: 'Chat with your documents and follow the citations back to the source.' },
];

export default function LandingPage() {
  const [wordIndex, setWordIndex] = useState(0);
  const [fading, setFading] = useState(false);
  const navigate = useNavigate();

  // Cycle through words with fade transition
  useEffect(() => {
    const interval = setInterval(() => {
      setFading(true);
      setTimeout(() => {
        setWordIndex((i) => (i + 1) % words.length);
        setFading(false);
      }, 400);
    }, 2200);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative bg-[#0d0b1e] overflow-x-hidden text-white">

      {/* top bar */}
      <header className="absolute top-0 inset-x-0 z-20 flex items-center justify-between px-6 sm:px-10 py-5">
        <div className="flex items-center gap-2.5">
          <Logo size="small" />
          <span className="text-lg font-semibold tracking-tight">DocuMind</span>
        </div>
        <nav className="flex items-center gap-2">
          <button
            onClick={() => navigate('/login')}
            className="px-4 py-2 rounded-full text-sm text-slate-300 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-400"
          >
            Log in
          </button>
          <button
            onClick={() => navigate('/signup')}
            className="px-4 py-2 rounded-full text-sm font-medium bg-white/10 hover:bg-white/20 border border-white/20 backdrop-blur-md transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-400"
          >
            Sign up
          </button>
        </nav>
      </header>

      {/* hero */}
      <section className="relative min-h-screen flex flex-col items-center justify-center">
        <div className="absolute inset-0 z-0">
          <Scene3D />
          <div className="absolute inset-0 bg-radial-[ellipse_at_center] from-transparent via-[#0d0b1e]/40 to-[#0d0b1e]/80 pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[#0d0b1e] pointer-events-none" />
        </div>

        <div className="relative z-10 flex flex-col items-center gap-10 px-6 text-center">
          <div>
            <h1 className="text-4xl sm:text-5xl font-bold text-white leading-tight tracking-tight">
              Productive{' '}
              <span
                className="inline-block px-3 py-1 rounded-lg bg-indigo-600 text-white transition-all duration-400"
                style={{ opacity: fading ? 0 : 1, transform: fading ? 'translateY(6px)' : 'translateY(0)' }}
              >
                {words[wordIndex]}
              </span>
            </h1>
            <p className="mt-4 text-slate-400 text-sm sm:text-base max-w-sm mx-auto">
              Your AI-powered document workspace. Chat, organise, and discover insights - instantly.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => navigate('/login')}
              className="px-7 py-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/20
                         text-white text-sm font-medium backdrop-blur-md transition-all
                         focus:outline-none focus:ring-2 focus:ring-indigo-400"
            >
              Already have an account? Login
            </button>
            <button
              onClick={() => navigate('/signup')}
              className="px-7 py-3 rounded-full bg-indigo-600 hover:bg-indigo-500 border border-indigo-500
                         text-white text-sm font-semibold backdrop-blur-md transition-all shadow-lg shadow-indigo-900/50
                         focus:outline-none focus:ring-2 focus:ring-indigo-400"
            >
              New here? Sign Up
            </button>
          </div>
        </div>

        <a
          href="#features"
          aria-label="Scroll to features"
          className="absolute bottom-8 z-10 text-slate-500 hover:text-slate-300 transition-colors animate-bounce"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </a>
      </section>

      {/* features */}
      <section id="features" className="relative z-10 px-6 sm:px-10 py-20 max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Everything your documents need</h2>
          <p className="mt-3 text-slate-400 text-sm sm:text-base max-w-xl mx-auto">
            Upload once, then search, question and act on your files from a single workspace.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: FeatureIcon, title, text }) => (
            <div
              key={title}
              className="rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md p-6 hover:bg-white/10 hover:border-indigo-400/40 transition-colors"
            >
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-indigo-600/30 text-indigo-300 mb-4">
                <FeatureIcon className="w-5 h-5" />
              </span>
              <h3 className="font-semibold mb-1.5">{title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* how it works */}
      <section className="relative z-10 px-6 sm:px-10 pb-20 max-w-5xl mx-auto">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-center mb-12">How it works</h2>
        <div className="grid gap-6 sm:grid-cols-3">
          {steps.map((step) => (
            <div key={step.n} className="text-center">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-indigo-600 font-semibold mb-4">
                {step.n}
              </span>
              <h3 className="font-semibold mb-1.5">{step.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* closing call to action */}
      <section className="relative z-10 px-6 sm:px-10 pb-24 max-w-3xl mx-auto">
        <div className="rounded-3xl bg-gradient-to-br from-indigo-600/30 to-purple-600/20 border border-white/10 backdrop-blur-md px-8 py-12 text-center">
          <DocumentIcon className="w-8 h-8 mx-auto text-indigo-300 mb-4" />
          <h2 className="text-2xl font-bold tracking-tight">Ready to put your documents to work?</h2>
          <p className="mt-2 text-slate-300 text-sm">Create a workspace and ask your first question in a minute.</p>
          <button
            onClick={() => navigate('/signup')}
            className="mt-6 px-7 py-3 rounded-full bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold shadow-lg shadow-indigo-900/50 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-400"
          >
            Get started
          </button>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/10 px-6 py-6 text-center text-xs text-slate-500">
        DocuMind - chat with your documents.
      </footer>
    </div>
  );
}
