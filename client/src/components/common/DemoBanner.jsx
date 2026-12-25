import { Info, RotateCcw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useIncidents } from '../../context/IncidentContext.jsx';

export default function DemoBanner({ compact = false }) {
  const { isDemoMode } = useAuth();
  const { resetDemoData } = useIncidents();

  if (!isDemoMode) return null;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl bg-cyan-500/[0.06] border border-cyan-400/20 text-xs text-slate-300 ${
        compact ? 'px-4 py-2.5' : 'px-4 py-3'
      }`}
    >
      <div className="flex items-start sm:items-center gap-2.5 min-w-0">
        <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
        <p className="leading-relaxed">
          <span className="font-semibold text-cyan-200">Sample Data Preview</span>
          <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
          Supabase credentials are not configured in this environment, so clearly labeled Karachi demo records are stored locally in your browser.
        </p>
      </div>
      <button
        type="button"
        onClick={resetDemoData}
        className="inline-flex items-center gap-1.5 text-cyan-300 hover:text-cyan-200 font-medium whitespace-nowrap shrink-0 px-2.5 py-1 rounded-lg hover:bg-cyan-400/10 transition-colors"
      >
        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
        Reset sample data
      </button>
    </div>
  );
}
