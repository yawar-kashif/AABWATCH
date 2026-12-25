import { Inbox } from 'lucide-react';

export default function EmptyState({ title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-xl aab-surface-subtle">
      <div className="w-11 h-11 rounded-xl bg-slate-800/70 border border-slate-700/60 flex items-center justify-center mb-3.5">
        <Inbox className="w-5 h-5 text-slate-400" aria-hidden="true" />
      </div>
      <h3 className="font-display text-base font-semibold text-slate-100">{title}</h3>
      {description ? (
        <p className="text-sm text-slate-400 mt-1.5 max-w-md leading-relaxed">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
