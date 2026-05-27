import { getAllIncidents } from './legacy-api.js';

export function transformIncident(legacy) {
  return {
    id: legacy.id,
    title: legacy.title === '' ? null : (legacy.title ?? null),
    description: legacy.description,
    severity: normalizeSeverity(legacy.severity),
    status: normalizeStatus(legacy.status),
    created_at: normalizeTimestamp(legacy.created),
    updated_at: normalizeTimestamp(legacy.updated),
    assignee: normalizeAssignee(legacy.assignee),
    tags: legacy.tags,
    source_system: legacy.source_system,
  };
}

export function deduplicateIncidents(incidents) {
  const seen = new Set();
  const result = [];
  for (const inc of incidents) {
    const key = `${inc.title}|${inc.created_at}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push(inc);
    }
  }
  return result;
}

export function computeStats(incidents) {
  const count_by_severity = { critical: 0, high: 0, low: 0, unknown: 0 };
  const count_by_status = { open: 0, in_progress: 0, resolved: 0, wontfix: 0 };
  let totalResolutionMs = 0;
  let resolvedCount = 0;

  for (const inc of incidents) {
    if (inc.severity in count_by_severity) count_by_severity[inc.severity]++;
    if (inc.status in count_by_status) count_by_status[inc.status]++;
    if (inc.status === 'resolved') {
      totalResolutionMs += new Date(inc.updated_at) - new Date(inc.created_at);
      resolvedCount++;
    }
  }

  return {
    total: incidents.length,
    count_by_severity,
    count_by_status,
    avg_resolution_time_ms: resolvedCount > 0 ? totalResolutionMs / resolvedCount : 0,
  };
}

export async function buildStore() {
  const raw = await getAllIncidents();
  return deduplicateIncidents(raw.map(transformIncident));
}

function normalizeSeverity(raw) {
  switch ((raw ?? '').toLowerCase().trim()) {
    case 'critical': return 'critical';
    case 'p1':       return 'critical';
    case 'high':     return 'high';
    case 'low':      return 'low';
    default:         return 'unknown';
  }
}

function normalizeStatus(raw) {
  const s = (raw ?? '').toLowerCase().replace(/-/g, ' ').trim();
  switch (s) {
    case 'open':        return 'open';
    case 'in progress': return 'in_progress';
    case 'resolved':    return 'resolved';
    case 'closed':      return 'resolved';
    case 'wontfix':     return 'wontfix';
    default:            return 'open';
  }
}

function normalizeTimestamp(raw) {
  const seconds = raw > 1_000_000_000_000 ? raw / 1000 : raw;
  return new Date(seconds * 1000).toISOString();
}

function normalizeAssignee(raw) {
  if (raw === null || raw === 'unassigned') return null;
  return raw;
}
