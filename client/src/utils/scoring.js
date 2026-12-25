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

export function explainPriorityScore(incident, allIncidents = []) {
  if (incident.status === 'Resolved' || incident.status === 'Rejected') {
    return {
      total: 0,
      breakdown: [
        { label: 'Incident closed', points: 0, max: 100 },
      ],
    };
  }

  const severityPoints = SEVERITY_WEIGHT[incident.severity] ?? 16;
  const categoryPoints = CATEGORY_WEIGHT[incident.category] ?? 8;
  const verificationPoints = VERIFICATION_WEIGHT[incident.status] ?? 5;

  const createdMs = incident.created_at ? new Date(incident.created_at).getTime() : Date.now();
  const ageHours = Math.max(0, (Date.now() - createdMs) / 3600000);
  const recencyPoints =
    ageHours <= 6 ? 14 : ageHours <= 24 ? 11 : ageHours <= 72 ? 8 : ageHours <= 168 ? 5 : 2;

  const nearbyCount = allIncidents.filter((other) => {
    if (!other || other.id === incident.id || other.status === 'Rejected') return false;
    return (
      haversineDistanceKm(
        Number(incident.latitude),
        Number(incident.longitude),
        Number(other.latitude),
        Number(other.longitude)
      ) <= 2.5
    );
  }).length;

  const clusterPoints = Math.min(14, nearbyCount * 4);

  const uniqueLocations = new Set(
    allIncidents
      .filter((other) => other && other.area && other.area === incident.area)
      .map((other) => `${Number(other.latitude).toFixed(2)},${Number(other.longitude).toFixed(2)}`)
  ).size;
  const spreadPoints = Math.min(10, uniqueLocations * 3);

  const total = Math.max(
    0,
    Math.min(100, Math.round(severityPoints + categoryPoints + verificationPoints + recencyPoints + clusterPoints + spreadPoints))
  );

  return {
    total,
    breakdown: [
      { label: 'Severity level', points: severityPoints, max: 34 },
      { label: 'Category risk', points: categoryPoints, max: 18 },
      { label: 'Report recency', points: recencyPoints, max: 14 },
      { label: 'Nearby report density', points: clusterPoints, max: 14 },
      { label: 'Verification status', points: verificationPoints, max: 10 },
      { label: 'Unique area spread', points: spreadPoints, max: 10 },
    ],
  };
}

export function calculateCityCrisisIndex(incidents = []) {
  const active = incidents.filter((i) => i.status !== 'Resolved' && i.status !== 'Rejected');
  if (active.length === 0) return 0;

  const scores = active.map((i) => explainPriorityScore(i, incidents).total);
  const avg = scores.reduce((sum, s) => sum + s, 0) / scores.length;
  return Math.round(avg);
}

export function computeAreaBreakdown(incidents = []) {
  const map = new Map();

  for (const inc of incidents) {
    const area = inc.area || 'Unspecified Area';
    if (!map.has(area)) {
      map.set(area, {
        area,
        total: 0,
        active: 0,
        critical: 0,
        resolved: 0,
        scoreSum: 0,
        uniqueCoords: new Set(),
      });
    }
    const row = map.get(area);
    row.total += 1;
    if (inc.status === 'Resolved') {
      row.resolved += 1;
    } else if (inc.status !== 'Rejected') {
      row.active += 1;
      row.scoreSum += explainPriorityScore(inc, incidents).total;
    }
    if (inc.severity === 'Critical' && inc.status !== 'Resolved' && inc.status !== 'Rejected') {
      row.critical += 1;
    }
    row.uniqueCoords.add(`${Number(inc.latitude).toFixed(3)},${Number(inc.longitude).toFixed(3)}`);
  }

  return Array.from(map.values())
    .map((row) => ({
      area: row.area,
      total: row.total,
      active: row.active,
      critical: row.critical,
      resolved: row.resolved,
      uniqueLocations: row.uniqueCoords.size,
      crisisScore: row.active > 0 ? Math.round(row.scoreSum / row.active) : 0,
    }))
    .sort((a, b) => b.crisisScore - a.crisisScore);
}
