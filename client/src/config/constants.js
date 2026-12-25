export const INCIDENT_CATEGORIES = [
  'Water Leakage',
  'Water Shortage',
  'Urban Flooding',
  'Contaminated Water',
  'Water Tanker Requirement',
  'Other Water Issues',
];

export const INCIDENT_SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];

export const WORKFLOW_STATUSES = [
  'Reported',
  'Verified',
  'Assigned',
  'In Progress',
  'Resolved',
];

export const ALL_STATUSES = [...WORKFLOW_STATUSES, 'Rejected'];

export const SEVERITY_COLORS = {
  Critical: '#ef4444',
  High: '#f97316',
  Medium: '#eab308',
  Low: '#22c55e',
};

export const SEVERITY_TEXT_CLASSES = {
  Critical: 'text-red-400',
  High: 'text-orange-400',
  Medium: 'text-yellow-400',
  Low: 'text-emerald-400',
};

export const STATUS_TEXT_CLASSES = {
  Reported: 'text-slate-300',
  Verified: 'text-sky-300',
  Assigned: 'text-cyan-300',
  'In Progress': 'text-amber-300',
  Resolved: 'text-emerald-300',
  Rejected: 'text-rose-400',
};

export const KARACHI_CENTER = [24.8607, 67.0011];

export const KARACHI_AREAS = [
  { name: 'Gulshan-e-Iqbal', lat: 24.918, lng: 67.097 },
  { name: 'PECHS', lat: 24.867, lng: 67.064 },
  { name: 'Clifton', lat: 24.8138, lng: 67.03 },
  { name: 'North Nazimabad', lat: 24.9372, lng: 67.0422 },
  { name: 'Federal B Area', lat: 24.9228, lng: 67.0581 },
  { name: 'DHA', lat: 24.8059, lng: 67.0649 },
  { name: 'Saddar', lat: 24.8607, lng: 67.0291 },
  { name: 'Korangi', lat: 24.8328, lng: 67.1524 },
  { name: 'Malir', lat: 24.8934, lng: 67.1945 },
  { name: 'Lyari', lat: 24.8669, lng: 66.9936 },
  { name: 'Orangi Town', lat: 24.9462, lng: 66.9977 },
  { name: 'Johar (Gulistan-e-Johar)', lat: 24.9154, lng: 67.1337 },
  { name: 'Nazimabad', lat: 24.9096, lng: 67.0332 },
  { name: 'SITE', lat: 24.9001, lng: 67.0005 },
  { name: 'Landhi', lat: 24.8421, lng: 67.1951 },
];

export const ASSET_IMAGES = {
  hero: '/src/assets/images/aabwatch_hero_karachi_1798138504549.jpg',
  leak: '/src/assets/images/incident_pipeline_leak_1798138504295.jpg',
  flood: '/src/assets/images/incident_urban_flooding_1798138504123.jpg',
  tanker: '/src/assets/images/incident_water_tanker_1798138504330.jpg',
  testing: '/src/assets/images/incident_water_testing_1798138506607.jpg',
};
