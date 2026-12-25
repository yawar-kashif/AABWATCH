import { INCIDENT_CATEGORIES, INCIDENT_SEVERITIES, KARACHI_BOUNDS } from '../utils/constants.js';

export function cleanString(value, maxLen = 1000) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function isValidCoordinate(lat, lng) {
  const nLat = Number(lat);
  const nLng = Number(lng);
  if (!Number.isFinite(nLat) || !Number.isFinite(nLng)) return false;
  return (
    nLat >= KARACHI_BOUNDS.minLat &&
    nLat <= KARACHI_BOUNDS.maxLat &&
    nLng >= KARACHI_BOUNDS.minLng &&
    nLng <= KARACHI_BOUNDS.maxLng
  );
}

export function validateAnalyzeInput(body = {}) {
  const title = cleanString(body.title, 160);
  const description = cleanString(body.description, 4000);
  const category = cleanString(body.category, 80);
  const address = cleanString(body.address, 240);

  if (description.length < 10) {
    return { error: 'Please provide a description of at least 10 characters for analysis.' };
  }

  const image =
    body.image &&
    typeof body.image.data === 'string' &&
    typeof body.image.mime_type === 'string' &&
    /^image\/(jpeg|png|webp)$/.test(body.image.mime_type) &&
    body.image.data.length <= 7_000_000
      ? { data: body.image.data, mime_type: body.image.mime_type }
      : null;

  return {
    value: {
      title: title || 'Water incident report',
      description,
      category: INCIDENT_CATEGORIES.includes(category) ? category : '',
      suggestedSeverity: INCIDENT_SEVERITIES.includes(body.severity) ? body.severity : '',
      address,
      image,
    },
  };
}
