import { getSupabaseAdmin } from '../config/supabase.js';
import { INCIDENT_STATUSES, STATUS_TRANSITIONS } from '../utils/constants.js';
import { calculatePriorityScore } from '../utils/scoring.js';
import { cleanString } from '../middleware/validate.js';

export async function updateIncidentStatus(req, res, next) {
  try {
    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) {
      return res.status(503).json({
        error: 'Supabase server credentials are not configured yet.',
        code: 'SUPABASE_NOT_CONFIGURED',
      });
    }

    const incidentId = cleanString(req.params.id, 64);
    const newStatus = cleanString(req.body?.status, 40);
    const note = cleanString(req.body?.note, 1000);
    const assignedTo = cleanString(req.body?.assigned_to, 120);
    const rejectionReason = cleanString(req.body?.rejection_reason, 500);

    if (!INCIDENT_STATUSES.includes(newStatus)) {
      return res.status(400).json({ error: 'Invalid status value.' });
    }

    const { data: incident, error: fetchError } = await supabaseAdmin
      .from('incidents')
      .select('*')
      .eq('id', incidentId)
      .single();

    if (fetchError || !incident) {
      return res.status(404).json({ error: 'Incident not found.' });
    }

    const allowed = STATUS_TRANSITIONS[incident.status] || [];
    if (newStatus !== incident.status && !allowed.includes(newStatus)) {
      return res.status(400).json({
        error: `Cannot transition from "${incident.status}" to "${newStatus}".`,
      });
    }

    const { data: allIncidents } = await supabaseAdmin
      .from('incidents')
      .select('id, latitude, longitude, area, status');

    const nextPriority = calculatePriorityScore(
      { ...incident, status: newStatus },
      allIncidents || []
    );

    const updates = {
      status: newStatus,
      priority_score: nextPriority,
      ...(assignedTo ? { assigned_to: assignedTo } : {}),
      ...(newStatus === 'Rejected' && rejectionReason ? { rejection_reason: rejectionReason } : {}),
    };

    const { data: updated, error: updateError } = await supabaseAdmin
      .from('incidents')
      .update(updates)
      .eq('id', incidentId)
      .select('*')
      .single();

    if (updateError) {
      throw updateError;
    }

    await supabaseAdmin.from('incident_history').insert({
      incident_id: incidentId,
      previous_status: incident.status,
      new_status: newStatus,
      changed_by: req.user.id,
      notes: note || rejectionReason || (assignedTo ? `Assigned to ${assignedTo}` : `Status updated to ${newStatus}`),
    });

    if (incident.user_id) {
      await supabaseAdmin.from('notifications').insert({
        user_id: incident.user_id,
        incident_id: incidentId,
        title: `Report status: ${newStatus}`,
        message: `Your report "${incident.title}" moved from ${incident.status} to ${newStatus}.`,
      });
    }

    return res.json({ incident: updated });
  } catch (err) {
    return next(err);
  }
}

export async function addAdminNote(req, res, next) {
  try {
    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) {
      return res.status(503).json({
        error: 'Supabase server credentials are not configured yet.',
      });
    }

    const incidentId = cleanString(req.params.id, 64);
    const note = cleanString(req.body?.note, 2000);
    if (note.length < 2) {
      return res.status(400).json({ error: 'Note must be at least 2 characters.' });
    }

    const { data, error } = await supabaseAdmin
      .from('admin_notes')
      .insert({
        incident_id: incidentId,
        admin_id: req.user.id,
        note,
      })
      .select('*')
      .single();

    if (error) throw error;
    return res.status(201).json({ note: data });
  } catch (err) {
    return next(err);
  }
}
