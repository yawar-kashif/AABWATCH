import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowUpRight, Download, Search } from 'lucide-react';
import { ALL_STATUSES } from '../config/constants.js';
import { useIncidents } from '../context/IncidentContext.jsx';
import { computeAreaBreakdown, explainPriorityScore } from '../utils/scoring.js';
import { exportIncidentsCsv, formatRelativeTime } from '../utils/format.js';
import AppShell from '../components/layout/AppShell.jsx';
import MetricCard from '../components/common/MetricCard.jsx';
import SeverityTag from '../components/common/SeverityTag.jsx';
import StatusTag from '../components/common/StatusTag.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

export default function AdminDashboard() {
  const { incidents, updateIncidentStatus } = useIncidents();
  const [statusFilter, setStatusFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busyId, setBusyId] = useState(null);

  const enriched = useMemo(
    () =>
      incidents.map((item) => ({
        ...item,
        computedScore: explainPriorityScore(item, incidents).total,
      })),
    [incidents]
  );

  const stats = useMemo(() => {
    const critical = enriched.filter(
      (i) => i.severity === 'Critical' && i.status !== 'Resolved' && i.status !== 'Rejected'
    ).length;
    const pending = enriched.filter((i) => i.status === 'Reported').length;
    const verified = enriched.filter((i) => i.status === 'Verified').length;
    const resolved = enriched.filter((i) => i.status === 'Resolved').length;
    return { total: enriched.length, critical, pending, verified, resolved };
  }, [enriched]);

  const priorityQueue = useMemo(
    () =>
      enriched
        .filter((i) => i.status !== 'Resolved' && i.status !== 'Rejected')
        .sort((a, b) => b.computedScore - a.computedScore)
        .slice(0, 5),
    [enriched]
  );

  const areaStats = useMemo(() => computeAreaBreakdown(incidents).slice(0, 5), [incidents]);

  const filteredTable = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enriched
      .filter((item) => {
        if (statusFilter !== 'All' && item.status !== statusFilter) return false;
        if (q) {
          const hay = `${item.title} ${item.area || ''} ${item.category} ${item.assigned_to || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.computedScore - a.computedScore);
  }, [enriched, statusFilter, query]);

  const handleQuickStatus = async (incidentId, nextStatus, extra = {}) => {
    setBusyId(incidentId);
    try {
      await updateIncidentStatus(incidentId, { status: nextStatus, ...extra });
    } catch (err) {
      toast.error(err.message || 'Status update failed.');
    } finally {
      setBusyId(null);
    }
  };

  const confirmReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    await handleQuickStatus(rejectTarget.id, 'Rejected', {
      rejection_reason: rejectReason.trim() || 'Invalid or duplicate report',
    });
    setRejectTarget(null);
    setRejectReason('');
  };

  return (
    <AppShell
      title="Admin Operations Console"
      subtitle="Verify reports, manage response queues, and coordinate field assignments."
      actions={
        <button
          type="button"
          onClick={() => exportIncidentsCsv(filteredTable)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl aab-btn-secondary text-xs font-medium whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
          Export CSV
        </button>
      }
    >
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <MetricCard label="Total Reports" value={stats.total} />
        <MetricCard label="Critical Open" value={stats.critical} tone="critical" />
        <MetricCard label="Pending Review" value={stats.pending} tone="amber" />
        <MetricCard label="Verified" value={stats.verified} tone="cyan" />
        <MetricCard label="Resolved" value={stats.resolved} tone="emerald" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 p-6 rounded-2xl aab-surface space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-white">Priority Queue</h2>
            <span className="text-xs text-slate-500">Sorted by Crisis Score</span>
          </div>
          {priorityQueue.length === 0 ? (
            <p className="text-sm text-slate-400">No active incidents awaiting dispatch.</p>
          ) : (
            <div className="divide-y divide-slate-400/[0.07]">
              {priorityQueue.map((item) => (
                <div
                  key={item.id}
                  className="py-3.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3 group"
                >
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/incidents/${item.id}`}
                      className="text-sm font-medium text-slate-100 group-hover:text-cyan-200 truncate block transition-colors"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs text-slate-500 mt-1">
                      {item.area || item.address} · {item.category} · {item.status}
                    </p>
                  </div>
                  <div className="flex items-center gap-3.5 shrink-0">
                    <SeverityTag severity={item.severity} />
                    <span className="font-mono text-sm font-semibold text-cyan-300 tabular-nums w-9 text-right">
                      {item.computedScore}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="xl:col-span-5 p-6 rounded-2xl aab-surface space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-white">Most Affected Areas</h2>
            <Link
              to="/analytics"
              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200 transition-colors"
            >
              Full analytics
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="space-y-3.5">
            {areaStats.map((row) => (
              <div key={row.area} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-200 font-medium">{row.area}</span>
                  <span className="text-slate-400 font-mono tabular-nums">
                    {row.active} active · {row.crisisScore}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800/80 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-sky-500 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, row.crisisScore)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Incident management table */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-white">Incident Management</h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search reports..."
                className="pl-9 pr-3.5 py-2 rounded-xl aab-input text-xs"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl aab-input text-xs"
            >
              <option value="All">All statuses</option>
              {ALL_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredTable.length === 0 ? (
          <EmptyState
            title="No incidents match filters"
            description="Clear your search query or change the status filter to inspect more reports."
          />
        ) : (
          <div className="rounded-2xl aab-surface overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-400/[0.1] bg-[#060f1f]/60 text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                    <th className="py-3.5 px-5">Incident</th>
                    <th className="py-3.5 px-4">Severity</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Score</th>
                    <th className="py-3.5 px-5 text-right">Quick Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-400/[0.07]">
                  {filteredTable.map((inc) => (
                    <tr key={inc.id} className="hover:bg-cyan-400/[0.03] transition-colors group">
                      <td className="py-3.5 px-5 min-w-[260px]">
                        <Link
                          to={`/incidents/${inc.id}`}
                          className="text-sm font-medium text-slate-100 group-hover:text-cyan-200 transition-colors"
                        >
                          {inc.title}
                        </Link>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {inc.area || inc.address} · {inc.category} · {formatRelativeTime(inc.created_at)}
                          {inc.is_demo ? ' · Sample' : ''}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <SeverityTag severity={inc.severity} />
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusTag status={inc.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-sm font-medium text-slate-200 tabular-nums">
                        {inc.computedScore}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2.5 text-xs">
                          {inc.status === 'Reported' ? (
                            <>
                              <button
                                type="button"
                                disabled={busyId === inc.id}
                                onClick={() => handleQuickStatus(inc.id, 'Verified')}
                                className="text-cyan-300 hover:text-cyan-200 font-medium disabled:opacity-40 transition-colors"
                              >
                                Verify
                              </button>
                              <button
                                type="button"
                                disabled={busyId === inc.id}
                                onClick={() => setRejectTarget(inc)}
                                className="text-rose-400 hover:text-rose-300 font-medium disabled:opacity-40 transition-colors"
                              >
                                Reject
                              </button>
                            </>
                          ) : inc.status === 'Verified' ? (
                            <button
                              type="button"
                              disabled={busyId === inc.id}
                              onClick={() =>
                                handleQuickStatus(inc.id, 'Assigned', {
                                  assigned_to: 'Field Response Unit',
                                })
                              }
                              className="text-cyan-300 hover:text-cyan-200 font-medium disabled:opacity-40 transition-colors"
                            >
                              Assign
                            </button>
                          ) : inc.status === 'Assigned' ? (
                            <button
                              type="button"
                              disabled={busyId === inc.id}
                              onClick={() => handleQuickStatus(inc.id, 'In Progress')}
                              className="text-amber-300 hover:text-amber-200 font-medium disabled:opacity-40 transition-colors"
                            >
                              Start work
                            </button>
                          ) : inc.status === 'In Progress' ? (
                            <button
                              type="button"
                              disabled={busyId === inc.id}
                              onClick={() => handleQuickStatus(inc.id, 'Resolved')}
                              className="text-emerald-400 hover:text-emerald-300 font-medium disabled:opacity-40 transition-colors"
                            >
                              Resolve
                            </button>
                          ) : null}
                          <Link
                            to={`/incidents/${inc.id}`}
                            className="text-slate-400 hover:text-white transition-colors"
                          >
                            Details
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Reject Reason Modal */}
      {rejectTarget ? (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={confirmReject}
            className="w-full max-w-md p-6 rounded-2xl aab-surface border-rose-500/25 space-y-4 aab-drawer-in"
          >
            <div className="space-y-1">
              <h3 className="font-display text-lg font-semibold text-white">Reject report</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{rejectTarget.title}</p>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="reject-reason" className="text-xs font-medium text-slate-300 block">
                Reason for rejection
              </label>
              <textarea
                id="reject-reason"
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Explain why this report cannot be verified..."
                className="w-full px-3.5 py-2.5 rounded-xl aab-input text-sm resize-y"
              />
            </div>
            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setRejectTarget(null);
                  setRejectReason('');
                }}
                className="px-4 py-2 rounded-xl aab-btn-secondary text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-500 text-white text-xs font-semibold hover:bg-rose-400 transition-colors"
              >
                Confirm rejection
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </AppShell>
  );
}
