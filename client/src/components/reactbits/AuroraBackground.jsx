export default function AuroraBackground({ className = '' }) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <div className="aab-aurora-blob aab-aurora-1" />
      <div className="aab-aurora-blob aab-aurora-2" />
      <div className="aab-aurora-blob aab-aurora-3" />
    </div>
  );
}
