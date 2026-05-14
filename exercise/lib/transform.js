const SEVERITY_MAP = {
  critical: 'critical',
  p1: 'critical',
  high: 'high',
  medium: 'medium',
  low: 'low'
};

const STATUS_MAP = {
  open: 'open',
  'in-progress': 'in_progress',
  'in progress': 'in_progress',
  resolved: 'resolved',
  closed: 'closed',
  wontfix: 'wontfix'
};

function normalizeSeverity(raw) {
  if (!raw || raw.trim() === '') return 'unknown';
  return SEVERITY_MAP[raw.toLowerCase()] || 'unknown';
}

function normalizeStatus(raw) {
  if (!raw || raw.trim() === '') return 'open';
  return STATUS_MAP[raw.toLowerCase()] || 'open';
}

function convertTimestamp(value) {
  if (value > 9999999999) {
    return new Date(value).toISOString();
  }
  return new Date(value * 1000).toISOString();
}

function normalizeAssignee(raw) {
  if (raw === null || raw === undefined || raw === 'unassigned') return null;
  if (raw.endsWith('@company.com')) {
    return raw.replace('@company.com', '');
  }
  return raw;
}

export function transformIncident(raw) {
  const createdAt = convertTimestamp(raw.created);
  const updatedAt = convertTimestamp(raw.updated);

  const now = new Date();
  const hasFutureDate = new Date(createdAt) > now || new Date(updatedAt) > now;

  return {
    id: raw.id,
    title: raw.title && raw.title.trim() !== '' ? raw.title : 'Untitled incident',
    description: raw.description || '',
    severity: normalizeSeverity(raw.severity),
    status: normalizeStatus(raw.status),
    created_at: createdAt,
    updated_at: updatedAt,
    assignee: normalizeAssignee(raw.assignee),
    tags: raw.tags || [],
    source_system: raw.source_system || '',
    has_future_date: hasFutureDate
  };
}
