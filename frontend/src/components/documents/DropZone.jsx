import { useState, useRef } from "react";
import { UploadIcon } from "../common/Icons";

export default function DropZone({ onFilesSelected }) {
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef(null);

  function handleDrop(e) {
    e.preventDefault();
    setDragActive(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length) onFilesSelected(files);
  }

  function handleChange(e) {
    const files = Array.from(e.target.files);
    if (files.length) onFilesSelected(files);
    e.target.value = ""; // allow re-selecting the same file
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      aria-label="Upload documents by dragging and dropping or clicking to browse"
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
      }}
      className={`cursor-pointer rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all
        focus:outline-none focus:ring-2 focus:ring-indigo-500
        ${dragActive
          ? "border-indigo-500 bg-indigo-500/10 scale-[1.01]"
          : "border-slate-300 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500/60 bg-white/50 dark:bg-slate-900/40 hover:bg-indigo-500/5"
        }`}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".pdf,.txt"
        onChange={handleChange}
        className="hidden"
      />
      <span
        className={`inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/25 transition-transform ${
          dragActive ? "-translate-y-1" : ""
        }`}
      >
        <UploadIcon className="w-7 h-7" />
      </span>
      <p className="mt-4 text-sm text-slate-800 dark:text-slate-200 font-medium">
        {dragActive ? "Drop to upload" : "Drag and drop files here, or click to browse"}
      </p>
      <div className="mt-3 flex items-center justify-center gap-2 text-xs">
        <span className="px-2 py-0.5 rounded-full border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300 font-medium">PDF</span>
        <span className="px-2 py-0.5 rounded-full border border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-300 font-medium">TXT</span>
        <span className="text-slate-500 dark:text-slate-500">up to 10 MB each</span>
      </div>
    </div>
  );
}
