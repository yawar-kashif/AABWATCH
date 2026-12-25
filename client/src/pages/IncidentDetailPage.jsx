import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import { WORKFLOW_STATUSES } from '../config/constants.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useIncidents } from '../context/IncidentContext.jsx';
import { explainPriorityScore } from '../utils/scoring.js';
import { formatDateTime } from '../utils/format.js';
import { formatCoords } from '../utils/geo.js';
import AppShell from '../components/layout/AppShell.jsx';
import KarachiMap from '../components/map/KarachiMap.jsx';
import SeverityTag from '../components/common/SeverityTag.jsx';
import StatusTag from '../components/common/StatusTag.jsx';
import LoadingSkeleton from '../components/common/LoadingSkeleton.jsx';

export default function IncidentDetailPage() {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const { incidents, fetchIncidentDetails, addAdminNote, updateIncidentStatus } = useIncidents();

  const [incident, setIncident] = useState(null);
  const [history, setHistory] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [noteInput, setNoteInput] = useState('');
  const [assigneeInput, setAssigneeInput] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchIncidentDetails(id);
      setIncident(data.incident);
      setHistory(data.history || []);
      setNotes(data.notes || []);
      setAssigneeInput(data.incident?.assigned_to || '');
    } catch (err) {
      toast.error(err.message || 'Could not load incident details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id, isAdmin, incidents.length]);

  const scoreInfo = useMemo(() => {
    if (!incident) return { total: 0, breakdown: [] };
    return explainPriorityScore(incident, incidents);
  }, [incident, incidents]);

  const handleStatusChange = async (nextStatus) => {
    if (!incident) return;
    setActionBusy(true);
    try {
      await updateIncidentStatus(incident.id, {
        status: nextStatus,
        assigned_to: assigneeInput.trim() || undefined,
      });
      await load();
    } catch (err) {
      toast.error(err.message || 'Failed to update status.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    setActionBusy(true);
    try {
      await addAdminNote(incident.id, noteInput);
      setNoteInput('');
      toast.success('Internal admin note added.');
      await load();
    } catch (err) {
      toast.error(err.message || 'Failed to save note.');
    } finally {
      setActionBusy(false);
    }
  };

  const currentWorkflowIdx = WORKFLOW_STATUSES.indexOf(incident?.status);

  return (
    <AppShell
      title={incident ? incident.title : 'Incident Details'}
      subtitle={incident ? `${incident.category} · ${incident.area || incident.address}` : ''}
      actions={
        <Link
          to="/map"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl aab-btn-secondary text-xs font-medium whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back to map
        </Link>
      }
    >
      {loading ? (
        <LoadingSkeleton count={5} />
      ) : !incident ? (
        <div className="p-10 rounded-2xl aab-surface text-center space-y-3">
          <h2 className="font-display text-lg font-semibold text-white">Incident not found</h2>
          <Link to="/map" className="text-sm text-cyan-300 hover:text-cyan-200 font-medium">
            Return to live incident map
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Workflow stepper */}
          <div className="p-5 sm:p-6 rounded-2xl aab-surface">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-3 text-xs">
                <SeverityTag severity={incident.severity} />
                <span className="text-slate-600" aria-hidden="true">·</span>
                <StatusTag status={incident.status} />
                {incident.is_demo ? (
                  <>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="text-cyan-300 font-medium">Sample demo record</span>
                  </>
                ) : null}
              </div>
              <span className="text-xs text-slate-500 tabular-nums">
                Submitted {formatDateTime(incident.created_at)}
              </span>
            </div>

            {incident.status === 'Rejected' ? (
              <p className="text-sm text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-xl px-4 py-3">
                Rejected: {incident.rejection_reason || 'Marked invalid by administrator.'}
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {WORKFLOW_STATUSES.map((st, idx) => {
                  const completed = currentWorkflowIdx >= idx;
                  return (
                    <div
                      key={st}
                      className={`px-3.5 py-2.5 rounded-xl border text-xs flex items-center gap-2 transition-colors ${
                        completed
                          ? 'bg-cyan-400/[0.1] border-cyan-400/30 text-cyan-200'
                          : 'bg-[#050b17]/70 border-slate-400/[0.08] text-slate-500'
                      }`}
                    >
                      {completed ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span className="truncate font-medium">{st}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <div className="xl:col-span-8 space-y-6">
              {incident.image_url ? (
                <div className="rounded-2xl overflow-hidden border border-slate-400/[0.14] bg-[#040a16]">
                  <img
                    src={incident.image_url}
                    alt={incident.title}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-[440px] object-cover"
                  />
                </div>
              ) : null}

              <div className="p-6 rounded-2xl aab-surface space-y-4">
                <h2 className="font-display text-lg font-semibold text-white">Report description</h2>
                <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {incident.description}
                </p>
                <div className="pt-4 border-t border-slate-400/[0.09] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <p className="text-slate-500 font-medium">Location</p>
                    <p className="text-slate-200 mt-1 leading-snug">{incident.address}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 font-medium">Coordinates</p>
                    <p className="text-slate-200 font-mono tabular-nums mt-1">
                      {formatCoords(incident.latitude, incident.longitude)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 font-medium">Assigned responder</p>
                    <p className="text-slate-200 mt-1">
                      {incident.assigned_to || 'Not assigned yet'}
                    </p>
                  </div>
                </div>
              </div>

              {incident.ai_summary ? (
                <div className="p-6 rounded-2xl aab-surface border-cyan-400/20 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                      <h2 className="font-display text-lg font-semibold text-white">
                        AI triage analysis
                      </h2>
                    </div>
                    {incident.ai_confidence !== null && incident.ai_confidence !== undefined ? (
                      <span className="text-xs font-mono text-cyan-300 tabular-nums">
                        Confidence {Math.round(Number(incident.ai_confidence) * 100)}%
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">{incident.ai_summary}</p>
                  {incident.ai_suggested_action ? (
                    <p className="text-sm text-cyan-300 leading-relaxed">
                      Suggested action: {incident.ai_suggested_action}
                    </p>
                  ) : null}
                  <p className="text-xs text-slate-500 pt-1">
                    Generated as triage guidance only; final verification rests with human administrators.
                  </p>
                </div>
              ) : null}

              <div className="p-6 rounded-2xl aab-surface space-y-4">
                <h2 className="font-display text-lg font-semibold text-white">Status history</h2>
                {history.length === 0 ? (
                  <p className="text-sm text-slate-400">No history entries recorded yet.</p>
                ) : (
                  <ol className="space-y-4">
                    {history.map((entry) => (
                      <li
                        key={entry.id}
                        className="pb-4 border-b border-slate-400/[0.08] last:border-b-0 last:pb-0"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-white">
                            {entry.previous_status
                              ? `${entry.previous_status} → ${entry.new_status}`
                              : entry.new_status}
                          </span>
                          <span className="text-slate-500 font-mono tabular-nums">
                            {formatDateTime(entry.created_at)}
                          </span>
                        </div>
                        {entry.notes ? (
                          <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">
                            {entry.notes}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>

            <div className="xl:col-span-4 space-y-6">
              <KarachiMap
                incidents={[incident]}
                center={[Number(incident.latitude), Number(incident.longitude)]}
                zoom={14}
                heightClass="h-[260px]"
                showLegend={false}
              />

              {/* Explainable Priority Score */}
              <div className="p-5 sm:p-6 rounded-2xl aab-surface space-y-4">
                <div>
                  <p className="text-xs font-medium text-slate-400">Crisis Intelligence Score</p>
                  <p className="font-display text-4xl font-semibold text-cyan-300 tabular-nums mt-1.5 tracking-tight">
                    {scoreInfo.total}
                    <span className="text-base font-normal text-slate-500"> / 100</span>
                  </p>
                </div>
                <div className="space-y-3 pt-3 border-t border-slate-400/[0.09]">
                  {scoreInfo.breakdown.map((row) => (
                    <div key={row.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">{row.label}</span>
                        <span className="font-mono text-slate-200 tabular-nums">
                          {row.points} / {row.max}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-800/80 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-cyan-400 to-sky-500 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, (row.points / row.max) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Admin Controls */}
              {isAdmin ? (
                <div className="p-5 sm:p-6 rounded-2xl aab-surface border-cyan-400/25 space-y-4">
                  <h3 className="font-display text-base font-semibold text-white">
                    Administrator Actions
                  </h3>
                  <div className="space-y-1.5">
                    <label htmlFor="assignee" className="text-xs font-medium text-slate-400">
                      Assign responder unit
                    </label>
                    <input
                      id="assignee"
                      type="text"
                      value={assigneeInput}
                      onChange={(e) => setAssigneeInput(e.target.value)}
                      placeholder="e.g., Zone East Field Unit"
                      className="w-full px-3.5 py-2 rounded-xl aab-input text-xs"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {['Verified', 'Assigned', 'In Progress', 'Resolved', 'Rejected'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={actionBusy}
                        onClick={() => handleStatusChange(st)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors disabled:opacity-40 ${
                          st === 'Rejected'
                            ? 'border-rose-500/35 text-rose-300 hover:bg-rose-500/15'
                            : incident.status === st
                            ? 'bg-cyan-400 text-slate-950 border-cyan-400 font-semibold'
                            : 'border-slate-500/35 text-slate-200 hover:bg-slate-800/70'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>

                  <form onSubmit={handleAddNote} className="pt-4 border-t border-slate-400/[0.09] space-y-2.5">
                    <label htmlFor="admin-note" className="text-xs font-medium text-slate-400 block">
                      Add internal admin note
                    </label>
                    <textarea
                      id="admin-note"
                      rows={2}
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Operational note visible only to admins..."
                      className="w-full px-3.5 py-2 rounded-xl aab-input text-xs resize-y"
                    />
                    <button
                      type="submit"
                      disabled={actionBusy || !noteInput.trim()}
                      className="w-full py-2.5 rounded-xl bg-cyan-400/[0.12] border border-cyan-400/25 text-cyan-200 text-xs font-medium hover:bg-cyan-400/[0.2] disabled:opacity-40 transition-colors"
                    >
                      Save internal note
                    </button>
                  </form>

                  {notes.length > 0 ? (
                    <div className="space-y-2.5 pt-3 border-t border-slate-400/[0.09]">
                      {notes.map((n) => (
                        <div key={n.id} className="text-xs space-y-1 p-3 rounded-xl bg-slate-900/60 border border-slate-400/[0.08]">
                          <p className="text-slate-200 leading-relaxed">{n.note}</p>
                          <p className="text-slate-500 font-mono">{formatDateTime(n.created_at)}</p>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
