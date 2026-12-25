import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Crosshair, FilePlus2, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  ALL_STATUSES,
  INCIDENT_CATEGORIES,
  INCIDENT_SEVERITIES,
  KARACHI_CENTER,
} from '../config/constants.js';
import { useIncidents } from '../context/IncidentContext.jsx';
import { formatRelativeTime } from '../utils/format.js';
import { isInKarachiBounds } from '../utils/geo.js';
import AppShell from '../components/layout/AppShell.jsx';
import KarachiMap from '../components/map/KarachiMap.jsx';
import SeverityTag from '../components/common/SeverityTag.jsx';
import StatusTag from '../components/common/StatusTag.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

export default function LiveMapPage() {
  const { incidents, realtimeActive } = useIncidents();
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [severityFilter, setSeverityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [mapCenter, setMapCenter] = useState(KARACHI_CENTER);
  const [mapZoom, setMapZoom] = useState(12);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return incidents.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (severityFilter !== 'All' && item.severity !== severityFilter) return false;
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.area || ''} ${item.address || ''} ${item.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [incidents, categoryFilter, severityFilter, statusFilter, query]);

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is unavailable in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        if (isInKarachiBounds(lat, lng)) {
          setMapCenter([lat, lng]);
          setMapZoom(14);
        } else {
          toast.error('Detected location is outside Karachi map coverage.');
        }
      },
      () => toast.error('Location permission denied.')
    );
  };

  return (
    <AppShell
      title="Live Incident Map"
      subtitle={
        realtimeActive
          ? 'Synced with Supabase Realtime across Karachi.'
          : 'Interactive Karachi map view with filtering by category, severity, and status.'
      }
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleLocateMe}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl aab-btn-secondary text-xs font-medium whitespace-nowrap"
          >
            <Crosshair className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
            <span className="hidden sm:inline">My location</span>
          </button>
          <Link
            to="/report"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl aab-btn-primary text-xs whitespace-nowrap"
          >
            <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
            Report
          </Link>
        </div>
      }
    >
      {/* Filters */}
      <div className="p-3 rounded-2xl aab-surface grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search area or title..."
            className="w-full pl-10 pr-3.5 py-2.5 rounded-xl aab-input text-sm"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl aab-input text-sm"
        >
          <option value="All">All categories</option>
          {INCIDENT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl aab-input text-sm"
        >
          <option value="All">All severities</option>
          {INCIDENT_SEVERITIES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl aab-input text-sm"
        >
          <option value="All">All statuses</option>
          {ALL_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 relative">
          <div
            className="pointer-events-none absolute -inset-1 rounded-[18px] bg-gradient-to-br from-cyan-500/18 via-transparent to-sky-500/15 blur-md"
            aria-hidden="true"
          />
          <div className="relative">
            <KarachiMap
              incidents={filtered}
              center={mapCenter}
              zoom={mapZoom}
              heightClass="h-[580px]"
              selectedId={selected?.id}
              onSelectIncident={(inc) => {
                setSelected(inc);
                setMapCenter([Number(inc.latitude), Number(inc.longitude)]);
                setMapZoom(14);
              }}
            />
          </div>
        </div>

        <div className="xl:col-span-4 space-y-4">
          {selected ? (
            <div className="p-5 rounded-2xl aab-surface border-cyan-400/30 space-y-3 aab-fade-up">
              <div className="flex items-center justify-between gap-2">
                <SeverityTag severity={selected.severity} />
                <StatusTag status={selected.status} />
              </div>
              <h2 className="font-display text-base font-semibold text-white leading-snug">
                {selected.title}
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">
                {selected.description}
              </p>
              <p className="text-xs text-slate-500">
                {selected.category} · {selected.area || selected.address}
                {selected.is_demo ? ' · Sample' : ''}
              </p>
              <div className="pt-3 border-t border-slate-400/[0.1] flex items-center justify-between text-xs">
                <span className="font-mono text-slate-300 tabular-nums">
                  Priority {selected.priority_score ?? 0}/100
                </span>
                <Link
                  to={`/incidents/${selected.id}`}
                  className="text-cyan-300 hover:text-cyan-200 font-medium transition-colors"
                >
                  Full details →
                </Link>
              </div>
            </div>
          ) : null}

          <div className="rounded-2xl aab-surface overflow-hidden">
            <div className="px-4 py-3.5 border-b border-slate-400/[0.1] bg-[#060f1f]/60 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">Matching incidents</span>
              <span className="font-mono text-cyan-300 tabular-nums">{filtered.length}</span>
            </div>

            {filtered.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  title="No matching pins"
                  description="Adjust category, severity, or status filters to see more reports."
                />
              </div>
            ) : (
              <div className="divide-y divide-slate-400/[0.07] max-h-[450px] overflow-y-auto">
                {filtered.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelected(item);
                      setMapCenter([Number(item.latitude), Number(item.longitude)]);
                      setMapZoom(14);
                    }}
                    className={`w-full text-left p-4 transition-colors space-y-1.5 ${
                      selected?.id === item.id
                        ? 'bg-cyan-400/[0.08]'
                        : 'hover:bg-slate-800/35'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <SeverityTag severity={item.severity} />
                      <span className="text-slate-500">{formatRelativeTime(item.created_at)}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-100 line-clamp-1">{item.title}</p>
                    <p className="text-xs text-slate-400">
                      {item.area || item.address} · {item.status}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
