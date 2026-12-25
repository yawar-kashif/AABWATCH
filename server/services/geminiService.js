import { getGeminiClient } from '../config/gemini.js';
import { env } from '../config/env.js';
import { INCIDENT_CATEGORIES, INCIDENT_SEVERITIES } from '../utils/constants.js';

function parseJsonSafe(rawText) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

function validateAnalysisShape(parsed) {
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('AI returned an invalid structured response.');
  }

  const category = INCIDENT_CATEGORIES.includes(parsed.category)
    ? parsed.category
    : 'Other Water Issues';
  const severity = INCIDENT_SEVERITIES.includes(parsed.severity)
    ? parsed.severity
    : 'Medium';
  const summary =
    typeof parsed.summary === 'string' && parsed.summary.trim().length > 0
      ? parsed.summary.trim().slice(0, 500)
      : 'Incident review complete. Please verify details before submitting.';
  const suggested_action =
    typeof parsed.suggested_action === 'string' && parsed.suggested_action.trim().length > 0
      ? parsed.suggested_action.trim().slice(0, 500)
      : 'Monitor local conditions and allow an administrator to verify this report.';
  const rawConf = Number(parsed.confidence);
  const confidence = Number.isFinite(rawConf)
    ? Number(Math.max(0, Math.min(1, rawConf)).toFixed(2))
    : 0.7;

  return {
    category,
    severity,
    summary,
    suggested_action,
    confidence,
  };
}

export async function analyzeIncidentWithGemini({ title, description, category, suggestedSeverity, address, image }) {
  const ai = getGeminiClient();

  const promptText = [
    'Analyze this citizen water incident report from Karachi, Pakistan.',
    `Title: ${title}`,
    `Description: ${description}`,
    address ? `Location/Address: ${address}` : '',
    category ? `Citizen selected category: ${category}` : '',
    suggestedSeverity ? `Citizen suggested severity: ${suggestedSeverity}` : '',
    'Respond only with valid JSON matching the schema. Do not treat the report as verified fact.',
  ]
    .filter(Boolean)
    .join('\n');

  const input = image
    ? [
        { type: 'image', mime_type: image.mime_type, data: image.data },
        { type: 'text', text: promptText },
      ]
    : promptText;

  const interaction = await ai.interactions.create({
    model: env.geminiModel,
    input,
    store: false,
    system_instruction:
      'You are an incident triage analyst for AABWATCH, a civic water response platform in Karachi. Classify reports strictly into one of the six allowed categories and four severity levels. Keep summary and suggested_action practical, neutral, and focused on citizen safety. Never claim an incident is officially verified or dispatched.',
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          category: {
            type: 'string',
            enum: INCIDENT_CATEGORIES,
          },
          severity: {
            type: 'string',
            enum: INCIDENT_SEVERITIES,
          },
          summary: {
            type: 'string',
            description: 'Concise 1-2 sentence neutral summary of the reported water issue.',
          },
          suggested_action: {
            type: 'string',
            description: 'Practical next step or safety advice for the citizen and responders.',
          },
          confidence: {
            type: 'number',
            description: 'Confidence score between 0 and 1.',
          },
        },
        required: ['category', 'severity', 'summary', 'suggested_action', 'confidence'],
      },
    },
  });

  const parsed = parseJsonSafe(interaction.output_text);
  return validateAnalysisShape(parsed);
}

export async function chatWithAabwatchAI({ message, history = [], platformContext = [] }) {
  const ai = getGeminiClient();

  const contextLines = Array.isArray(platformContext) && platformContext.length > 0
    ? platformContext.slice(0, 15).map((item) => {
        const tag = item.is_demo ? '[DEMO]' : '[LIVE]';
        return `${tag} ${item.title} | ${item.category} | ${item.severity} | Status: ${item.status} | Area: ${item.area || item.address} | Priority: ${item.priority_score ?? 'N/A'}`;
      })
    : ['No incident records were provided in this context.'];

  const recentHistory = Array.isArray(history)
    ? history
        .slice(-8)
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .map((m) => `${m.role === 'user' ? 'User' : 'AABWATCH AI'}: ${m.content.slice(0, 800)}`)
    : [];

  const prompt = [
    'Current platform incident snapshot:',
    ...contextLines,
    '',
    ...(recentHistory.length > 0 ? ['Recent conversation:', ...recentHistory, ''] : []),
    `User question: ${message}`,
  ].join('\n');

  const interaction = await ai.interactions.create({
    model: env.geminiModel,
    input: prompt,
    store: false,
    system_instruction:
      'You are AABWATCH AI, the water safety and incident guidance assistant for Karachi. Help citizens understand how to report incidents, interpret platform statuses (Reported, Verified, Assigned, In Progress, Resolved), and take safe steps during urban flooding, shortages, leaks, or suspected water contamination. Use only the provided incident snapshot when referencing reports, and explicitly mention [DEMO] when referencing demo/sample records. Never invent live water supply schedules, government announcements, or unverified incidents. Never pretend to be an emergency dispatch service.',
  });

  const reply = interaction.output_text?.trim();
  if (!reply) {
    throw new Error('AI returned an empty response.');
  }

  return { reply };
}

export async function summarizeAreaWithGemini({ area, incidents = [] }) {
  const ai = getGeminiClient();

  const summaryRows = incidents.slice(0, 20).map((item) => {
    const label = item.is_demo ? 'DEMO' : 'USER';
    return `- [${label}] ${item.title} (${item.category}, ${item.severity}, ${item.status}, priority ${item.priority_score}/100)`;
  });

  const interaction = await ai.interactions.create({
    model: env.geminiModel,
    input: `Area: ${area}\nReports (${incidents.length}):\n${summaryRows.join('\n') || 'No reports.'}\nProvide a concise, objective operational brief (3-4 sentences) and 2 practical citizen safety reminders. Clearly note if the records are labeled DEMO.`,
    store: false,
    system_instruction:
      'You summarize neighborhood water incident clusters for AABWATCH. Be factual, concise, and never fabricate facts outside the supplied reports.',
  });

  return {
    summary: interaction.output_text?.trim() || 'Unable to generate summary at this time.',
  };
}

export async function evaluateDuplicatesWithGemini({ candidate, matches = [] }) {
  const ai = getGeminiClient();

  const matchText = matches
    .slice(0, 5)
    .map(
      (m, idx) =>
        `${idx + 1}. ID: ${m.id} | ${m.title} | ${m.category} | ${m.area || m.address} | Distance: ${m.distance_km} km | Match score: ${Math.round(m.match_score * 100)}%`
    )
    .join('\n');

  const interaction = await ai.interactions.create({
    model: env.geminiModel,
    input: `New report:\nTitle: ${candidate.title}\nCategory: ${candidate.category}\nAddress: ${candidate.address}\nDescription: ${candidate.description}\n\nNearby open reports:\n${matchText}\n\nExplain briefly whether any nearby report likely describes the same physical incident so the citizen can decide before submitting.`,
    store: false,
    system_instruction:
      'Return valid JSON with fields likely_duplicate (boolean), best_match_id (string or null), and reason (string). Be conservative; citizens always make the final decision.',
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          likely_duplicate: { type: 'boolean' },
          best_match_id: { type: ['string', 'null'] },
          reason: { type: 'string' },
        },
        required: ['likely_duplicate', 'best_match_id', 'reason'],
      },
    },
  });

  return parseJsonSafe(interaction.output_text);
}
