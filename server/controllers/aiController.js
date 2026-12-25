import {
  analyzeIncidentWithGemini,
  chatWithAabwatchAI,
  evaluateDuplicatesWithGemini,
  summarizeAreaWithGemini,
} from '../services/geminiService.js';
import { cleanString, isValidCoordinate, validateAnalyzeInput } from '../middleware/validate.js';
import { findDuplicateCandidates } from '../utils/scoring.js';
import { getSupabaseAdmin } from '../config/supabase.js';

export async function analyzeIncident(req, res, next) {
  try {
    const { error, value } = validateAnalyzeInput(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const analysis = await analyzeIncidentWithGemini(value);
    return res.json({
      analysis,
      disclaimer:
        'AI suggestions assist triage only and are not verified facts. Administrators confirm final status.',
    });
  } catch (err) {
    return next(err);
  }
}

export async function chatAssistant(req, res, next) {
  try {
    const message = cleanString(req.body?.message, 1500);
    if (!message) {
      return res.status(400).json({ error: 'Please enter a message for AABWATCH AI.' });
    }

    const history = Array.isArray(req.body?.history) ? req.body.history : [];
    let platformContext = Array.isArray(req.body?.platformContext) ? req.body.platformContext : [];

    const supabaseAdmin = getSupabaseAdmin();
    if (supabaseAdmin && platformContext.length === 0) {
      const { data } = await supabaseAdmin
        .from('public_incidents')
        .select('id, title, category, severity, status, area, address, priority_score, is_demo')
        .order('priority_score', { ascending: false })
        .limit(15);
      if (Array.isArray(data)) {
        platformContext = data;
      }
    }

    const result = await chatWithAabwatchAI({ message, history, platformContext });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function summarizeArea(req, res, next) {
  try {
    const area = cleanString(req.body?.area, 120);
    const incidents = Array.isArray(req.body?.incidents) ? req.body.incidents : [];

    if (!area) {
      return res.status(400).json({ error: 'Area name is required.' });
    }

    const result = await summarizeAreaWithGemini({ area, incidents });
    return res.json({
      area,
      ...result,
    });
  } catch (err) {
    return next(err);
  }
}

export async function detectDuplicate(req, res, next) {
  try {
    const title = cleanString(req.body?.title, 160);
    const description = cleanString(req.body?.description, 4000);
    const category = cleanString(req.body?.category, 80);
    const address = cleanString(req.body?.address, 240);
    const latitude = Number(req.body?.latitude);
    const longitude = Number(req.body?.longitude);
    const useAi = Boolean(req.body?.useAi);

    if (!isValidCoordinate(latitude, longitude)) {
      return res.status(400).json({ error: 'Valid Karachi coordinates are required.' });
    }

    let existingIncidents = Array.isArray(req.body?.existingIncidents)
      ? req.body.existingIncidents
      : [];

    const supabaseAdmin = getSupabaseAdmin();
    if (supabaseAdmin && existingIncidents.length === 0) {
      const { data } = await supabaseAdmin
        .from('public_incidents')
        .select('id, title, description, category, severity, status, latitude, longitude, address, area, is_demo, created_at')
        .not('status', 'in', '("Rejected","Resolved")')
        .limit(150);
      if (Array.isArray(data)) {
        existingIncidents = data;
      }
    }

    const candidate = { title, description, category, address, latitude, longitude };
    const matches = findDuplicateCandidates(candidate, existingIncidents);

    let aiAssessment = null;
    if (useAi && matches.length > 0) {
      try {
        aiAssessment = await evaluateDuplicatesWithGemini({ candidate, matches });
      } catch (aiErr) {
        aiAssessment = { error: aiErr.message || 'AI duplicate explanation unavailable.' };
      }
    }

    return res.json({
      matches,
      aiAssessment,
    });
  } catch (err) {
    return next(err);
  }
}
