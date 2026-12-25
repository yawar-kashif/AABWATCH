import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, FilePlus2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useIncidents } from '../context/IncidentContext.jsx';
import { formatRelativeTime } from '../utils/format.js';
import AppShell from '../components/layout/AppShell.jsx';
import MetricCard from '../components/common/MetricCard.jsx';
import SeverityTag from '../components/common/SeverityTag.jsx';
import StatusTag from '../components/common/StatusTag.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import LoadingSkeleton from '../components/common/LoadingSkeleton.jsx';

export default function CitizenDashboard() {
  const { user, profile } = useAuth();
  const { incidents, notifications, loading, markNotificationRead } = useIncidents();

  const myIncidents = useMemo(
    () => incidents.filter((item) => !user?.id || item.user_id === user.id),
    [incidents, user?.id]
  );

  const stats = useMemo(() => {
    const pending = myIncidents.filter((i) => i.status === 'Reported' || i.status === 'Verified').length;
    const inProgress = myIncidents.filter((i) => i.status === 'Assigned' || i.status === 'In Progress').length;
    const resolved = myIncidents.filter((i) => i.status === 'Resolved').length;
    return {
      total: myIncidents.length,
      pending,
      inProgress,
      resolved,
    };
  }, [myIncidents]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <AppShell
      title={`Welcome, ${profile?.full_name || 'Citizen'}`}
      subtitle="Track your submitted water incident reports and status updates."
      actions={
        <Link
          to="/report"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl aab-btn-primary text-sm whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="w-4 h-4" aria-hidden="true" />
          Report Problem
        </Link>
      }
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Total Reports" value={stats.total} detail="Submitted by your account" />
        <MetricCard label="Pending Review" value={stats.pending} detail="Reported or verified" tone="amber" />
        <MetricCard label="In Progress" value={stats.inProgress} detail="Assigned or active field work" tone="cyan" />
        <MetricCard label="Resolved" value={stats.resolved} detail="Closed incidents" tone="emerald" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-white">Your recent reports</h2>
            <Link
              to="/map"
              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200 transition-colors"
            >
              View live Karachi map
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <LoadingSkeleton count={4} />
          ) : myIncidents.length === 0 ? (
            <EmptyState
              title="No reports submitted yet"
              description="Report a pipeline leak, shortage, urban flooding spot, or suspected contamination to begin tracking."
              action={
                <Link
                  to="/report"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl aab-btn-primary text-sm"
                >
                  Submit First Report
                </Link>
              }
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
                      <th className="py-3.5 px-5 text-right">Priority</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-400/[0.07]">
                    {myIncidents.map((inc) => (
                      <tr
                        key={inc.id}
                        className="hover:bg-cyan-400/[0.03] transition-colors group"
                      >
                        <td className="py-4 px-5 min-w-[240px]">
                          <Link
                            to={`/incidents/${inc.id}`}
                            className="text-sm font-medium text-slate-100 group-hover:text-cyan-200 transition-colors"
                          >
                            {inc.title}
                          </Link>
                          <p className="text-xs text-slate-500 mt-1">
                            {inc.category} · {inc.area || inc.address} · {formatRelativeTime(inc.created_at)}
                            {inc.is_demo ? ' · Sample' : ''}
                          </p>
                        </td>
                        <td className="py-4 px-4">
                          <SeverityTag severity={inc.severity} />
                        </td>
                        <td className="py-4 px-4">
                          <StatusTag status={inc.status} />
                        </td>
                        <td className="py-4 px-5 text-right font-mono text-sm font-medium text-slate-200 tabular-nums">
                          {inc.priority_score ?? 0}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-white">Notifications</h2>
            <span className="text-xs font-mono text-slate-400 tabular-nums">{unreadCount} unread</span>
          </div>

          {notifications.length === 0 ? (
            <EmptyState
              title="No updates yet"
              description="Status changes and assignments on your reports will appear here."
            />
          ) : (
            <div className="rounded-2xl aab-surface divide-y divide-slate-400/[0.07] overflow-hidden">
              {notifications.slice(0, 8).map((item) => (
                <div
                  key={item.id}
                  className={`p-4 space-y-1.5 transition-colors hover:bg-slate-800/25 ${
                    item.is_read ? 'opacity-65' : 'bg-cyan-400/[0.025]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-slate-100 leading-snug">{item.title}</p>
                    {!item.is_read ? (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(item.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-cyan-400/10 transition-colors shrink-0"
                        title="Mark as read"
                        aria-label="Mark notification as read"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    ) : null}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{item.message}</p>
                  <div className="flex items-center justify-between pt-1.5 text-[11px] text-slate-500">
                    <span>{formatRelativeTime(item.created_at)}</span>
                    {item.incident_id ? (
                      <Link
                        to={`/incidents/${item.incident_id}`}
                        className="text-cyan-300 hover:text-cyan-200 font-medium transition-colors"
                      >
                        Open report →
                      </Link>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
