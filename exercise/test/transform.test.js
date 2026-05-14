import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTimestamp, transformIncident, deduplicateIncidents } from '../lib/transform.js';

describe('normalizeTimestamp', () => {
  it('returns null for falsy input', () => {
    assert.equal(normalizeTimestamp(0), null);
    assert.equal(normalizeTimestamp(null), null);
    assert.equal(normalizeTimestamp(undefined), null);
  });

  it('handles unix seconds', () => {
    assert.equal(normalizeTimestamp(1712847600), '2024-04-11T15:00:00.000');
  });

  it('handles unix milliseconds', () => {
    assert.equal(normalizeTimestamp(1713452400000), '2024-04-18T15:00:00.000');
  });
});

describe('transformIncident', () => {
  const base = {
    id: 'INC-001',
    title: 'Test incident',
    description: 'Something broke',
    severity: 'CRITICAL',
    status: 'In-Progress',
    created: 1712847600,
    updated: 1712934000,
    assignee: 'user@example.com',
    tags: ['api'],
    source_system: 'pagerduty',
  };

  it('normalizes severity to lowercase canonical form', () => {
    assert.equal(transformIncident({ ...base, severity: 'CRITICAL' }).severity, 'critical');
    assert.equal(transformIncident({ ...base, severity: 'HIGH' }).severity, 'high');
    assert.equal(transformIncident({ ...base, severity: 'high' }).severity, 'high');
    assert.equal(transformIncident({ ...base, severity: 'P1' }).severity, 'critical');
    assert.equal(transformIncident({ ...base, severity: 'Low' }).severity, 'low');
    assert.equal(transformIncident({ ...base, severity: '' }).severity, null);
    assert.equal(transformIncident({ ...base, severity: 'bogus' }).severity, null);
  });

  it('normalizes status', () => {
    assert.equal(transformIncident({ ...base, status: 'In-Progress' }).status, 'in_progress');
    assert.equal(transformIncident({ ...base, status: 'in progress' }).status, 'in_progress');
    assert.equal(transformIncident({ ...base, status: 'OPEN' }).status, 'open');
    assert.equal(transformIncident({ ...base, status: 'wontfix' }).status, 'wont_fix');
    assert.equal(transformIncident({ ...base, status: 'resolved' }).status, 'resolved');
    assert.equal(transformIncident({ ...base, status: 'closed' }).status, 'closed');
  });

  it('converts timestamps to ISO 8601 without Z suffix', () => {
    const result = transformIncident(base);
    assert.match(result.created_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}$/);
    assert.match(result.updated_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}$/);
  });

  it('converts millisecond timestamps correctly', () => {
    const result = transformIncident({ ...base, created: 1713452400000 });
    assert.equal(result.created_at, '2024-04-18T15:00:00.000');
  });

  it('maps empty title to null', () => {
    assert.equal(transformIncident({ ...base, title: '' }).title, null);
  });

  it('maps "unassigned" assignee to null', () => {
    assert.equal(transformIncident({ ...base, assignee: 'unassigned' }).assignee, null);
    assert.equal(transformIncident({ ...base, assignee: null }).assignee, null);
  });

  it('defaults tags to empty array when missing', () => {
    const result = transformIncident({ ...base, tags: undefined });
    assert.deepEqual(result.tags, []);
  });

  it('preserves id, description, tags, and source', () => {
    const result = transformIncident(base);
    assert.equal(result.id, 'INC-001');
    assert.equal(result.description, 'Something broke');
    assert.deepEqual(result.tags, ['api']);
    assert.equal(result.source, 'pagerduty');
  });
});

describe('deduplicateIncidents', () => {
  const a = { id: 'INC-001', title: 'Foo', description: 'Bar' };
  const b = { id: 'INC-002', title: 'Baz', description: 'Qux' };
  const dupA = { id: 'INC-003', title: 'Foo', description: 'Bar' };

  it('removes records with identical title+description', () => {
    const result = deduplicateIncidents([a, b, dupA]);
    assert.equal(result.length, 2);
    assert.equal(result[0].id, 'INC-001');
    assert.equal(result[1].id, 'INC-002');
  });

  it('keeps first occurrence', () => {
    const result = deduplicateIncidents([dupA, a]);
    assert.equal(result[0].id, 'INC-003');
  });

  it('returns all records when none are duplicates', () => {
    const result = deduplicateIncidents([a, b]);
    assert.equal(result.length, 2);
  });

  it('returns empty array for empty input', () => {
    assert.deepEqual(deduplicateIncidents([]), []);
  });
});
