export function isInKarachiBounds(lat, lng) {
  const nLat = Number(lat);
  const nLng = Number(lng);
  if (!Number.isFinite(nLat) || !Number.isFinite(nLng)) return false;
  return nLat >= 24.5 && nLat <= 25.6 && nLng >= 66.5 && nLng <= 67.6;
}

export function formatCoords(lat, lng) {
  const nLat = Number(lat);
  const nLng = Number(lng);
  if (!Number.isFinite(nLat) || !Number.isFinite(nLng)) return '—';
  return `${nLat.toFixed(4)}° N, ${nLng.toFixed(4)}° E`;
}
