export default function AnimatedBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-slate-950">
      <div className="aurora-blob aurora-blob-1" />
      <div className="aurora-blob aurora-blob-2" />
      <div className="aurora-blob aurora-blob-3" />
      <div className="absolute inset-0 bg-slate-950/40" />
    </div>
  );
}