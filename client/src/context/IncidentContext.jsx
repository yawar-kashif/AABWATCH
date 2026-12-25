import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { api } from '../config/api.js';
import { isSupabaseConfigured, supabase } from '../config/supabase.js';
import {
  DEMO_ADMIN_NOTES,
  DEMO_HISTORY,
  DEMO_INCIDENTS,
  DEMO_NOTIFICATIONS,
} from '../data/demoData.js';
import { explainPriorityScore } from '../utils/scoring.js';
import { useAuth } from './AuthContext.jsx';

const IncidentContext = createContext(null);

const STORAGE_KEYS = {
  incidents: 'aabwatch_demo_incidents_v1',
  history: 'aabwatch_demo_history_v1',
  notifications: 'aabwatch_demo_notifications_v1',
  notes: 'aabwatch_demo_notes_v1',
};

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function IncidentProvider({ children }) {
  const { user, profile, isAdmin, isDemoMode } = useAuth();
  const [incidents, setIncidents] = useState([]);
  const [historyMap, setHistoryMap] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [adminNotesMap, setAdminNotesMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [realtimeActive, setRealtimeActive] = useState(false);

  const loadDemoStore = useCallback(() => {
    const list = readLocal(STORAGE_KEYS.incidents, DEMO_INCIDENTS);
    const hist = readLocal(STORAGE_KEYS.history, DEMO_HISTORY);
    const notifs = readLocal(STORAGE_KEYS.notifications, DEMO_NOTIFICATIONS);
    const notes = readLocal(STORAGE_KEYS.notes, DEMO_ADMIN_NOTES);

    const groupedHistory = hist.reduce((acc, item) => {
      if (!acc[item.incident_id]) acc[item.incident_id] = [];
      acc[item.incident_id].push(item);
      return acc;
    }, {});

    const groupedNotes = notes.reduce((acc, item) => {
      if (!acc[item.incident_id]) acc[item.incident_id] = [];
      acc[item.incident_id].push(item);
      return acc;
    }, {});

    setIncidents(list);
    setHistoryMap(groupedHistory);
    setNotifications(notifs);
    setAdminNotesMap(groupedNotes);
    setError(null);
    setLoading(false);
  }, []);

  const fetchSupabaseIncidents = useCallback(async () => {
    if (!supabase) return;
    try {
      setError(null);
      const { data, error: fetchError } = await supabase
        .from('public_incidents')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;
      setIncidents(data || []);
    } catch (err) {
      setError(err.message || 'Unable to load incidents from Supabase.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    if (!supabase || !user?.id) {
      if (!isDemoMode) setNotifications([]);
      return;
    }

    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(25);

    if (data) setNotifications(data);
  }, [user?.id, isDemoMode]);

  useEffect(() => {
    if (isDemoMode || !supabase) {
      loadDemoStore();
      setRealtimeActive(false);
      return;
    }

    fetchSupabaseIncidents();
    fetchNotifications();

    const channel = supabase
      .channel('aabwatch-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'incidents' },
        () => {
          fetchSupabaseIncidents();
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications' },
        () => {
          fetchNotifications();
        }
      )
      .subscribe((status) => {
        setRealtimeActive(status === 'SUBSCRIBED');
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isDemoMode, loadDemoStore, fetchSupabaseIncidents, fetchNotifications]);

  const uploadIncidentImage = useCallback(async (file) => {
    if (!file) return null;

    if (isDemoMode || !supabase) {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      });
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const filePath = `${user?.id || 'anon'}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from('incident-images')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from('incident-images').getPublicUrl(filePath);
    return data?.publicUrl || null;
  }, [isDemoMode, user?.id]);

  const submitIncident = useCallback(async (payload, imageFile) => {
    const uploadedUrl = imageFile ? await uploadIncidentImage(imageFile) : null;
    const now = new Date().toISOString();

    if (isDemoMode || !supabase) {
      const id = `local-inc-${Date.now()}`;
      const newIncident = {
        id,
        user_id: user?.id || 'demo-citizen-1',
        title: payload.title.trim(),
        description: payload.description.trim(),
        category: payload.category,
        severity: payload.severity || 'Medium',
        status: 'Reported',
        latitude: Number(payload.latitude),
        longitude: Number(payload.longitude),
        address: payload.address.trim(),
        area: payload.area || 'Karachi',
        image_url: uploadedUrl,
        ai_detected_category: payload.ai_detected_category || null,
        ai_severity: payload.ai_severity || null,
        ai_summary: payload.ai_summary || null,
        ai_suggested_action: payload.ai_suggested_action || null,
        ai_confidence: payload.ai_confidence ?? null,
        assigned_to: null,
        rejection_reason: null,
        possible_duplicate_of: payload.possible_duplicate_of || null,
        is_demo: true,
        created_at: now,
        updated_at: now,
      };
      newIncident.priority_score = explainPriorityScore(newIncident, incidents).total;

      const updatedList = [newIncident, ...incidents];
      const existingHist = readLocal(STORAGE_KEYS.history, DEMO_HISTORY);
      const nextHist = [
        ...existingHist,
        {
          id: `lh-${Date.now()}`,
          incident_id: id,
          previous_status: null,
          new_status: 'Reported',
          changed_by: profile?.full_name || 'Citizen Reporter',
          notes: 'Initial report submitted via local preview sandbox.',
          created_at: now,
        },
      ];
      const existingNotifs = readLocal(STORAGE_KEYS.notifications, DEMO_NOTIFICATIONS);
      const nextNotifs = [
        {
          id: `ln-${Date.now()}`,
          user_id: user?.id || 'demo-citizen-1',
          incident_id: id,
          title: 'Report submitted',
          message: `"${newIncident.title}" has been logged with status Reported.`,
          is_read: false,
          created_at: now,
        },
        ...existingNotifs,
      ];

      localStorage.setItem(STORAGE_KEYS.incidents, JSON.stringify(updatedList));
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(nextHist));
      localStorage.setItem(STORAGE_KEYS.notifications, JSON.stringify(nextNotifs));

      setIncidents(updatedList);
      setHistoryMap((prev) => ({ ...prev, [id]: [nextHist[nextHist.length - 1]] }));
      setNotifications(nextNotifs);
      return newIncident;
    }

    const tempScore = explainPriorityScore(
      {
        ...payload,
        status: 'Reported',
        created_at: now,
      },
      incidents
    ).total;

    const { data, error: insertError } = await supabase
      .from('incidents')
      .insert({
        user_id: user.id,
        title: payload.title.trim(),
        description: payload.description.trim(),
        category: payload.category,
        severity: payload.severity || 'Medium',
        status: 'Reported',
        latitude: Number(payload.latitude),
        longitude: Number(payload.longitude),
        address: payload.address.trim(),
        area: payload.area || null,
        image_url: uploadedUrl,
        ai_detected_category: payload.ai_detected_category || null,
        ai_severity: payload.ai_severity || null,
        ai_summary: payload.ai_summary || null,
        ai_suggested_action: payload.ai_suggested_action || null,
        ai_confidence: payload.ai_confidence ?? null,
        priority_score: tempScore,
        possible_duplicate_of: payload.possible_duplicate_of || null,
        is_demo: false,
      })
      .select('*')
      .single();

    if (insertError) throw insertError;

    await supabase.from('incident_history').insert({
      incident_id: data.id,
      previous_status: null,
      new_status: 'Reported',
      changed_by: user.id,
      notes: 'Incident report submitted by citizen.',
    });

    await fetchSupabaseIncidents();
    return data;
  }, [isDemoMode, user, profile?.full_name, incidents, uploadIncidentImage, fetchSupabaseIncidents]);

  const fetchIncidentDetails = useCallback(async (incidentId) => {
    if (isDemoMode || !supabase) {
      const incident = incidents.find((i) => i.id === incidentId) || null;
      return {
        incident,
        history: (historyMap[incidentId] || []).sort(
          (a, b) => new Date(a.created_at) - new Date(b.created_at)
        ),
        notes: isAdmin ? adminNotesMap[incidentId] || [] : [],
      };
    }

    const [{ data: inc }, { data: hist }, notesRes] = await Promise.all([
      supabase.from('public_incidents').select('*').eq('id', incidentId).single(),
      supabase
        .from('incident_history')
        .select('*')
        .eq('incident_id', incidentId)
        .order('created_at', { ascending: true }),
      isAdmin
        ? supabase
            .from('admin_notes')
            .select('*')
            .eq('incident_id', incidentId)
            .order('created_at', { ascending: false })
        : Promise.resolve({ data: [] }),
    ]);

    return {
      incident: inc || null,
      history: hist || [],
      notes: notesRes?.data || [],
    };
  }, [isDemoMode, incidents, historyMap, adminNotesMap, isAdmin]);

  const updateIncidentStatus = useCallback(async (incidentId, { status, assigned_to, rejection_reason, note }) => {
    const now = new Date().toISOString();

    if (isDemoMode || !supabase) {
      const target = incidents.find((i) => i.id === incidentId);
      if (!target) throw new Error('Incident not found.');

      const nextIncident = {
        ...target,
        status,
        assigned_to: assigned_to !== undefined ? assigned_to : target.assigned_to,
        rejection_reason: status === 'Rejected' ? rejection_reason || note || 'Marked invalid' : target.rejection_reason,
        updated_at: now,
      };
      nextIncident.priority_score = explainPriorityScore(nextIncident, incidents).total;

      const updatedList = incidents.map((i) => (i.id === incidentId ? nextIncident : i));
      const existingHist = readLocal(STORAGE_KEYS.history, DEMO_HISTORY);
      const histEntry = {
        id: `lh-${Date.now()}`,
        incident_id: incidentId,
        previous_status: target.status,
        new_status: status,
        changed_by: profile?.full_name || 'Admin (Demo)',
        notes: note || rejection_reason || (assigned_to ? `Assigned to ${assigned_to}` : `Status updated to ${status}`),
        created_at: now,
      };
      const nextHist = [...existingHist, histEntry];
      const existingNotifs = readLocal(STORAGE_KEYS.notifications, DEMO_NOTIFICATIONS);
      const nextNotifs = [
        {
          id: `ln-${Date.now()}`,
          user_id: target.user_id || 'demo-citizen-1',
          incident_id: incidentId,
          title: `Report status: ${status}`,
          message: `"${target.title}" moved from ${target.status} to ${status}.`,
          is_read: false,
          created_at: now,
        },
        ...existingNotifs,
      ];

      localStorage.setItem(STORAGE_KEYS.incidents, JSON.stringify(updatedList));
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(nextHist));
      localStorage.setItem(STORAGE_KEYS.notifications, JSON.stringify(nextNotifs));

      setIncidents(updatedList);
      setHistoryMap((prev) => ({
        ...prev,
        [incidentId]: [...(prev[incidentId] || []), histEntry],
      }));
      setNotifications(nextNotifs);
      toast.success(`Incident updated to ${status}`);
      return nextIncident;
    }

    // Production path: protected server-side Express admin route
    try {
      const { data } = await api.patch(`/admin/incidents/${incidentId}/status`, {
        status,
        assigned_to,
        rejection_reason,
        note,
      });
      await fetchSupabaseIncidents();
      toast.success(`Incident updated to ${status}`);
      return data.incident;
    } catch {
      // Fallback to direct RLS-enforced Supabase admin update if service role key is not configured on Express
      const target = incidents.find((i) => i.id === incidentId);
      const nextScore = target
        ? explainPriorityScore({ ...target, status }, incidents).total
        : 0;
      const { data: updated, error: updateErr } = await supabase
        .from('incidents')
        .update({
          status,
          priority_score: nextScore,
          ...(assigned_to !== undefined ? { assigned_to } : {}),
          ...(status === 'Rejected' && rejection_reason ? { rejection_reason } : {}),
        })
        .eq('id', incidentId)
        .select('*')
        .single();

      if (updateErr) throw updateErr;

      await supabase.from('incident_history').insert({
        incident_id: incidentId,
        previous_status: target?.status || null,
        new_status: status,
        changed_by: user.id,
        notes: note || rejection_reason || `Updated to ${status}`,
      });

      await fetchSupabaseIncidents();
      toast.success(`Incident updated to ${status}`);
      return updated;
    }
  }, [isDemoMode, incidents, profile?.full_name, user?.id, fetchSupabaseIncidents]);

  const addAdminNote = useCallback(async (incidentId, noteText) => {
    const clean = noteText.trim();
    if (!clean) throw new Error('Please enter a note.');
    const now = new Date().toISOString();

    if (isDemoMode || !supabase) {
      const noteObj = {
        id: `lnote-${Date.now()}`,
        incident_id: incidentId,
        admin_id: user?.id || 'demo-admin-1',
        author: profile?.full_name || 'Admin (Demo)',
        note: clean,
        created_at: now,
      };
      const existing = readLocal(STORAGE_KEYS.notes, DEMO_ADMIN_NOTES);
      const next = [noteObj, ...existing];
      localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(next));
      setAdminNotesMap((prev) => ({
        ...prev,
        [incidentId]: [noteObj, ...(prev[incidentId] || [])],
      }));
      return noteObj;
    }

    const { data, error: noteErr } = await supabase
      .from('admin_notes')
      .insert({
        incident_id: incidentId,
        admin_id: user.id,
        note: clean,
      })
      .select('*')
      .single();

    if (noteErr) throw noteErr;
    return data;
  }, [isDemoMode, user?.id, profile?.full_name]);

  const markNotificationRead = useCallback(async (notifId) => {
    if (isDemoMode || !supabase) {
      const updated = notifications.map((n) => (n.id === notifId ? { ...n, is_read: true } : n));
      localStorage.setItem(STORAGE_KEYS.notifications, JSON.stringify(updated));
      setNotifications(updated);
      return;
    }

    await supabase.from('notifications').update({ is_read: true }).eq('id', notifId);
    setNotifications((prev) => prev.map((n) => (n.id === notifId ? { ...n, is_read: true } : n)));
  }, [isDemoMode, notifications]);

  const resetDemoData = useCallback(() => {
    if (!isDemoMode) return;
    localStorage.setItem(STORAGE_KEYS.incidents, JSON.stringify(DEMO_INCIDENTS));
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(DEMO_HISTORY));
    localStorage.setItem(STORAGE_KEYS.notifications, JSON.stringify(DEMO_NOTIFICATIONS));
    localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(DEMO_ADMIN_NOTES));
    loadDemoStore();
    toast.success('Sample demo dataset restored.');
  }, [isDemoMode, loadDemoStore]);

  const value = {
    incidents,
    notifications,
    loading,
    error,
    realtimeActive,
    isSupabaseConfigured,
    refreshIncidents: isDemoMode ? loadDemoStore : fetchSupabaseIncidents,
    submitIncident,
    fetchIncidentDetails,
    updateIncidentStatus,
    addAdminNote,
    markNotificationRead,
    resetDemoData,
  };

  return <IncidentContext.Provider value={value}>{children}</IncidentContext.Provider>;
}

export function useIncidents() {
  const ctx = useContext(IncidentContext);
  if (!ctx) throw new Error('useIncidents must be used inside IncidentProvider');
  return ctx;
}
