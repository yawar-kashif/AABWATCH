export function SkeletonRow() {
  return (
    <div className="h-14 w-full rounded-xl bg-slate-900/60 border border-slate-800/70 animate-pulse" />
  );
}

export function SkeletonCard() {
  return (
    <div className="p-5 rounded-xl aab-surface-subtle space-y-3 animate-pulse">
      <div className="h-3.5 w-24 rounded bg-slate-800/80" />
      <div className="h-8 w-20 rounded bg-slate-800/80" />
      <div className="h-3 w-36 rounded bg-slate-800/70" />
    </div>
  );
}

export default function LoadingSkeleton({ count = 4 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, idx) => (
        <SkeletonRow key={idx} />
      ))}
    </div>
  );
}
