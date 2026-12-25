const SEVERITY_WEIGHT = {
  Critical: 34,
  High: 25,
  Medium: 16,
  Low: 8,
};

const CATEGORY_WEIGHT = {
  'Contaminated Water': 18,
  'Urban Flooding': 16,
  'Water Leakage': 14,
  'Water Shortage': 13,
  'Water Tanker Requirement': 10,
  'Other Water Issues': 8,
};

const VERIFICATION_WEIGHT = {
  Verified: 10,
  Assigned: 9,
  'In Progress': 8,
  Reported: 5,
  Resolved: 0,
  Rejected: 0,
};

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'near', 'have', 'has',
  'been', 'are', 'was', 'were', 'not', 'but', 'our', 'their', 'into', 'over',
  'since', 'very', 'water', 'area', 'road', 'street', 'block', 'karachi', 'demo',
]);

export function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function tokenize(text) {
  return new Set(
    String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
  );
}

export function jaccardSimilarity(textA, textB) {
  const a = tokenize(textA);
  const b = tokenize(textB);
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection += 1;
  }
  return intersection / (a.size + b.size - intersection);
}

export function calculatePriorityScore(incident, relatedIncidents = []) {
  if (incident.status === 'Resolved' || incident.status === 'Rejected') {
    return 0;
  }

  const severityPoints = SEVERITY_WEIGHT[incident.severity] ?? 16;
  const categoryPoints = CATEGORY_WEIGHT[incident.category] ?? 8;
  const verificationPoints = VERIFICATION_WEIGHT[incident.status] ?? 5;

  const createdMs = incident.created_at ? new Date(incident.created_at).getTime() : Date.now();
  const ageHours = Math.max(0, (Date.now() - createdMs) / 3600000);
  const recencyPoints = ageHours <= 6 ? 14 : ageHours <= 24 ? 11 : ageHours <= 72 ? 8 : ageHours <= 168 ? 5 : 2;

  const nearbyCount = relatedIncidents.filter((other) => {
    if (!other || other.id === incident.id || other.status === 'Rejected') return false;
    const dist = haversineDistanceKm(
      Number(incident.latitude),
      Number(incident.longitude),
      Number(other.latitude),
      Number(other.longitude)
    );
    return dist <= 2.5;
  }).length;

  const clusterPoints = Math.min(14, nearbyCount * 4);
  const uniqueLocations = new Set(
    relatedIncidents
      .filter((other) => other && other.area && other.area === incident.area)
      .map((other) => `${Number(other.latitude).toFixed(2)},${Number(other.longitude).toFixed(2)}`)
  ).size;
  const spreadPoints = Math.min(10, uniqueLocations * 3);

  const raw = severityPoints + categoryPoints + verificationPoints + recencyPoints + clusterPoints + spreadPoints;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function findDuplicateCandidates(target, existingIncidents = []) {
  const candidates = [];
  const targetText = `${target.title || ''} ${target.description || ''} ${target.address || ''}`;

  for (const item of existingIncidents) {
    if (!item || item.status === 'Rejected' || item.status === 'Resolved') continue;

    const distanceKm = haversineDistanceKm(
      Number(target.latitude),
      Number(target.longitude),
      Number(item.latitude),
      Number(item.longitude)
    );

    const sameCategory = item.category === target.category;
    const textScore = jaccardSimilarity(
      targetText,
      `${item.title || ''} ${item.description || ''} ${item.address || ''}`
    );

    const proximityScore =
      distanceKm <= 0.4 ? 1 : distanceKm <= 1.0 ? 0.8 : distanceKm <= 2.0 ? 0.55 : distanceKm <= 3.5 ? 0.25 : 0;

    const combined = proximityScore * 0.52 + textScore * 0.33 + (sameCategory ? 0.15 : 0);

    if ((distanceKm <= 2.0 && (sameCategory || textScore >= 0.18)) || combined >= 0.48) {
      candidates.push({
        id: item.id,
        title: item.title,
        category: item.category,
        severity: item.severity,
        status: item.status,
        address: item.address,
        area: item.area,
        created_at: item.created_at,
        distance_km: Number(distanceKm.toFixed(2)),
        text_similarity: Number(textScore.toFixed(2)),
        match_score: Number(Math.min(0.99, combined).toFixed(2)),
        same_category: sameCategory,
        is_demo: Boolean(item.is_demo),
      });
    }
  }

  return candidates.sort((a, b) => b.match_score - a.match_score).slice(0, 5);
}
