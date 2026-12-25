export const INCIDENT_CATEGORIES = [
  'Water Leakage',
  'Water Shortage',
  'Urban Flooding',
  'Contaminated Water',
  'Water Tanker Requirement',
  'Other Water Issues',
];

export const INCIDENT_SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];

export const INCIDENT_STATUSES = [
  'Reported',
  'Verified',
  'Assigned',
  'In Progress',
  'Resolved',
  'Rejected',
];

export const STATUS_TRANSITIONS = {
  Reported: ['Verified', 'Rejected', 'Assigned'],
  Verified: ['Assigned', 'In Progress', 'Rejected'],
  Assigned: ['In Progress', 'Resolved', 'Rejected'],
  'In Progress': ['Resolved', 'Assigned'],
  Resolved: [],
  Rejected: ['Reported'],
};

export const KARACHI_BOUNDS = {
  minLat: 24.5,
  maxLat: 25.6,
  minLng: 66.5,
  maxLng: 67.6,
};
