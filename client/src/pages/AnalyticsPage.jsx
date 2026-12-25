import { Suspense, lazy, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Loader2, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../config/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useIncidents } from '../context/IncidentContext.jsx';
import {
  calculateCityCrisisIndex,
  computeAreaBreakdown,
  explainPriorityScore,
} from '../utils/scoring.js';
import AppShell from '../components/layout/AppShell.jsx';
import MetricCard from '../components/common/MetricCard.jsx';
import SeverityTag from '../components/common/SeverityTag.jsx';

const AnalyticsOrbStrip = lazy(() => import('../components/three/AnalyticsOrbStrip.jsx'));

const CHART_COLORS = ['#06b6d4', '#38bdf8', '#f97316', '#ef4444', '#22c55e', '#94a3b8'];

export default function AnalyticsPage() {
  const { incidents } = useIncidents();
  const { isDemoMode } = useAuth();
  const [selectedArea, setSelectedArea] = useState('');
  const [areaBrief, setAreaBrief] = useState('');
  const [briefLoading, setBriefLoading] = useState(false);

  const areaRows = useMemo(() => computeAreaBreakdown(incidents), [incidents]);
  const cityScore = useMemo(() => calculateCityCrisisIndex(incidents), [incidents]);

  const categoryData = useMemo(() => {
    const counts = new Map();
    for (const inc of incidents) {
      counts.set(inc.category, (counts.get(inc.category) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [incidents]);

  const statusData = useMemo(() => {
    const counts = new Map();
    for (const inc of incidents) {
      counts.set(inc.status, (counts.get(inc.status) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, value]) => ({ name, value }));
  }, [incidents]);

  const highPriority = useMemo(
    () =>
      incidents
        .filter((i) => i.status !== 'Resolved' && i.status !== 'Rejected')
        .map((i) => ({ ...i, computedScore: explainPriorityScore(i, incidents).total }))
        .sort((a, b) => b.computedScore - a.computedScore)
        .slice(0, 6),
    [incidents]
  );

  const resolvedCount = incidents.filter((i) => i.status === 'Resolved').length;
  const resolutionRate = incidents.length > 0 ? Math.round((resolvedCount / incidents.length) * 100) : 0;

  const generateAreaBrief = async (areaName) => {
    setSelectedArea(areaName);
    setAreaBrief('');
    setBriefLoading(true);
    try {
      const areaIncidents = incidents.filter((i) => (i.area || 'Unspecified Area') === areaName);
      const { data } = await api.post('/ai/summarize-area', {
        area: areaName,
        incidents: areaIncidents,
      });
      setAreaBrief(data.summary || '');
    } catch (err) {
      toast.error(err.message || 'Could not generate AI area brief.');
    } finally {
      setBriefLoading(false);
    }
  };

  const dataLabel = isDemoMode ? 'Sample demo records' : 'Live Supabase records';

  return (
    <AppShell
      title="Water Crisis Intelligence"
      subtitle={`Explainable 0–100 priority scoring computed from ${dataLabel}.`}
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="City Crisis Index"
          value={`${cityScore}/100`}
          detail="Average active incident priority"
          tone="cyan"
        />
        <MetricCard
          label="Tracked Areas"
          value={areaRows.length}
          detail="Neighborhoods with reports"
        />
        <MetricCard
          label="High Priority Open"
          value={highPriority.filter((i) => i.computedScore >= 70).length}
          detail="Score 70 or higher"
          tone="critical"
        />
        <MetricCard
          label="Resolution Rate"
          value={`${resolutionRate}%`}
          detail={`${resolvedCount} of ${incidents.length} resolved`}
          tone="emerald"
        />
      </div>

      {/* Transparent scoring formula + 3D Area Crisis Topology */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-6 p-6 rounded-2xl aab-surface flex flex-col justify-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-400">
            Explainable Intelligence
          </p>
          <h2 className="font-display text-lg font-semibold text-white mt-1.5">
            How the Water Crisis Intelligence Score works
          </h2>
          <p className="text-xs text-slate-400 mt-2.5 leading-relaxed">
            Every open incident receives a deterministic 0–100 score — never an arbitrary AI number. Weights combine
            <span className="text-slate-200 font-medium"> Severity (max 34)</span>,
            <span className="text-slate-200 font-medium"> Category risk (max 18)</span>,
            <span className="text-slate-200 font-medium"> Recency (max 14)</span>,
            <span className="text-slate-200 font-medium"> Nearby cluster density within 2.5 km (max 14)</span>,
            <span className="text-slate-200 font-medium"> Verification status (max 10)</span>, and
            <span className="text-slate-200 font-medium"> Unique affected locations in the area (max 10)</span>.
            Resolved and rejected reports score 0.
          </p>
        </div>
        <div className="xl:col-span-6">
          <Suspense
            fallback={
              <div className="h-[240px] rounded-2xl aab-surface flex items-center justify-center text-xs text-slate-400">
                Loading 3D pressure view...
              </div>
            }
          >
            <AnalyticsOrbStrip areaRows={areaRows} cityScore={cityScore} className="h-[240px]" />
          </Suspense>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 p-6 rounded-2xl aab-surface space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Area Crisis Score Comparison
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{dataLabel}</p>
          </div>
          <div className="h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={areaRows.slice(0, 8)} margin={{ top: 8, right: 12, left: -12, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis
                  dataKey="area"
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={{ stroke: 'rgba(148,163,184,0.16)' }}
                  tickLine={false}
                  angle={-20}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(34,211,238,0.06)' }}
                  contentStyle={{
                    backgroundColor: 'rgba(6, 14, 29, 0.96)',
                    borderColor: 'rgba(56, 189, 248, 0.25)',
                    borderRadius: 10,
                    fontSize: 12,
                    color: '#f1f5f9',
                  }}
                />
                <Bar dataKey="crisisScore" name="Crisis Score" fill="#06b6d4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 p-6 rounded-2xl aab-surface space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-white">Category Distribution</h2>
            <p className="text-xs text-slate-400 mt-0.5">Share of recorded water incident types</p>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={2.5}
                  stroke="rgba(4,9,20,0.6)"
                  strokeWidth={2}
                >
                  {categoryData.map((entry, idx) => (
                    <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(6, 14, 29, 0.96)',
                    borderColor: 'rgba(56, 189, 248, 0.25)',
                    borderRadius: 10,
                    fontSize: 12,
                    color: '#f1f5f9',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
            {categoryData.map((cat, idx) => (
              <div key={cat.name} className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 truncate text-slate-300">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                  />
                  <span className="truncate">{cat.name}</span>
                </span>
                <span className="font-mono text-slate-400 tabular-nums">{cat.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Area Breakdown Table + AI Brief */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 rounded-2xl aab-surface overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-400/[0.1] bg-[#060f1f]/60">
            <h2 className="font-display text-base font-semibold text-white">Most Affected Areas</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Select an area to generate a Gemini operational brief
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-400/[0.09] text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                  <th className="py-3 px-5">Area</th>
                  <th className="py-3 px-3 text-right">Active</th>
                  <th className="py-3 px-3 text-right">Critical</th>
                  <th className="py-3 px-3 text-right">Locations</th>
                  <th className="py-3 px-5 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-400/[0.07]">
                {areaRows.map((row) => (
                  <tr
                    key={row.area}
                    className={`transition-colors ${
                      selectedArea === row.area ? 'bg-cyan-400/[0.07]' : 'hover:bg-cyan-400/[0.03]'
                    }`}
                  >
                    <td className="py-3.5 px-5">
                      <button
                        type="button"
                        onClick={() => generateAreaBrief(row.area)}
                        className="text-sm font-medium text-cyan-300 hover:text-cyan-200 text-left transition-colors"
                      >
                        {row.area}
                      </button>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-sm text-slate-200 tabular-nums">
                      {row.active}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-sm text-red-400 tabular-nums">
                      {row.critical}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-sm text-slate-400 tabular-nums">
                      {row.uniqueLocations}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono text-sm font-semibold text-white tabular-nums">
                      {row.crisisScore}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-5 space-y-6">
          <div className="p-6 rounded-2xl aab-surface border-cyan-400/20 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-white">
                AI Area Operational Brief
              </h2>
            </div>
            {!selectedArea ? (
              <p className="text-sm text-slate-400 leading-relaxed">
                Click any neighborhood name in the table to summarize its current incident cluster with Gemini AI.
              </p>
            ) : briefLoading ? (
              <div className="flex items-center gap-2.5 text-sm text-slate-400 py-3">
                <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                Summarizing {selectedArea}...
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-cyan-300 font-semibold">{selectedArea}</p>
                <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
                  {areaBrief}
                </p>
              </div>
            )}
          </div>

          <div className="p-6 rounded-2xl aab-surface space-y-3.5">
            <h2 className="font-display text-base font-semibold text-white">
              Resolution Status Breakdown
            </h2>
            <div className="space-y-2.5">
              {statusData.map((row) => (
                <div
                  key={row.name}
                  className="flex items-center justify-between text-xs pb-2 border-b border-slate-400/[0.06] last:border-b-0 last:pb-0"
                >
                  <span className="text-slate-300">{row.name}</span>
                  <span className="font-mono font-medium text-slate-100 tabular-nums">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* High Priority List */}
      <div className="p-6 rounded-2xl aab-surface space-y-4">
        <h2 className="font-display text-base font-semibold text-white">
          Top High-Priority Incidents
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {highPriority.map((item) => (
            <Link
              key={item.id}
              to={`/incidents/${item.id}`}
              className="p-4 rounded-xl bg-[#050c19]/85 border border-slate-400/[0.1] hover:border-cyan-400/35 hover:-translate-y-0.5 transition-all space-y-2"
            >
              <div className="flex items-center justify-between text-xs">
                <SeverityTag severity={item.severity} />
                <span className="font-mono font-semibold text-cyan-300 tabular-nums">
                  {item.computedScore}/100
                </span>
              </div>
              <p className="text-sm font-medium text-white line-clamp-2 leading-snug">
                {item.title}
              </p>
              <p className="text-xs text-slate-500">
                {item.area || item.address} · {item.category}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
