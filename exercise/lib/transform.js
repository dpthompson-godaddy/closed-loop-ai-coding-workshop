const SEVERITY_MAP = {
  critical: 'critical', p1: 'critical',
  high: 'high',
  medium: 'medium', p2: 'medium',
  low: 'low', p3: 'low',
};

const STATUS_MAP = {
  open: 'open',
  'in-progress': 'in_progress', 'in progress': 'in_progress',
  resolved: 'resolved',
  closed: 'closed',
  wontfix: 'wont_fix', 'wont_fix': 'wont_fix',
};

export function normalizeTimestamp(value) {
  if (!value) return null;
  const seconds = value > 1e11 ? value / 1000 : value;
  return new Date(seconds * 1000).toISOString().replace('Z', '');
}

export function transformIncident(raw) {
  return {
    id: raw.id,
    title: raw.title || null,
    description: raw.description || null,
    severity: SEVERITY_MAP[raw.severity?.toLowerCase()] ?? null,
    status: STATUS_MAP[raw.status?.toLowerCase()] ?? null,
    created_at: normalizeTimestamp(raw.created),
    updated_at: normalizeTimestamp(raw.updated),
    assignee: raw.assignee && raw.assignee !== 'unassigned' ? raw.assignee : null,
    tags: raw.tags ?? [],
    source: raw.source_system ?? null,
  };
}

export function deduplicateIncidents(incidents) {
  const seen = new Map();
  for (const inc of incidents) {
    const key = `${inc.title}||${inc.description}`;
    if (!seen.has(key)) seen.set(key, inc);
  }
  return [...seen.values()];
}
