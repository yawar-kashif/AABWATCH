export function formatDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-PK', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-PK', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelativeTime(isoString) {
  if (!isoString) return '';
  const diffMs = Date.now() - new Date(isoString).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function validateImageFile(file) {
  if (!file) return null;
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    return 'Please upload a JPEG, PNG, or WebP image.';
  }
  if (file.size > 5 * 1024 * 1024) {
    return 'Image file must be smaller than 5 MB.';
  }
  return null;
}

export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.readAsDataURL(file);
  });
}

export function exportIncidentsCsv(incidents = []) {
  const headers = [
    'ID',
    'Title',
    'Category',
    'Severity',
    'Status',
    'Priority Score',
    'Area',
    'Address',
    'Latitude',
    'Longitude',
    'Assigned To',
    'Sample Data',
    'Created At',
  ];

  const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const rows = incidents.map((i) =>
    [
      i.id,
      i.title,
      i.category,
      i.severity,
      i.status,
      i.priority_score ?? 0,
      i.area || '',
      i.address || '',
      i.latitude,
      i.longitude,
      i.assigned_to || '',
      i.is_demo ? 'Yes' : 'No',
      i.created_at,
    ]
      .map(escape)
      .join(',')
  );

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `aabwatch-incidents-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
