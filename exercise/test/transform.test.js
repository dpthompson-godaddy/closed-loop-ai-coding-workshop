import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { transformIncident, deduplicateIncidents } from '../lib/transform.js';

const base = {
  id: 'INC-TEST',
  title: 'Test incident',
  description: 'Test description',
  severity: 'HIGH',
  status: 'open',
  created: 1712847600,
  updated: 1712847600,
  assignee: null,
  tags: [],
  source_system: 'test',
};

describe('severity normalization', () => {
  const cases = [
    ['CRITICAL', 'critical'],
    ['critical', 'critical'],
    ['P1',       'critical'],
    ['HIGH',     'high'],
    ['high',     'high'],
    ['Low',      'low'],
    ['low',      'low'],
    ['LOW',      'low'],
    ['',         'unknown'],
  ];
  for (const [input, expected] of cases) {
    it(`"${input}" → "${expected}"`, () => {
      assert.equal(transformIncident({ ...base, severity: input }).severity, expected);
    });
  }
});

describe('status normalization', () => {
  const cases = [
    ['open',        'open'],
    ['OPEN',        'open'],
    ['In-Progress', 'in_progress'],
    ['in progress', 'in_progress'],
    ['in-progress', 'in_progress'],
    ['resolved',    'resolved'],
    ['closed',      'resolved'],
    ['wontfix',     'wontfix'],
  ];
  for (const [input, expected] of cases) {
    it(`"${input}" → "${expected}"`, () => {
      assert.equal(transformIncident({ ...base, status: input }).status, expected);
    });
  }
});

describe('timestamp normalization', () => {
  it('converts seconds timestamp to ISO 8601', () => {
    const result = transformIncident({ ...base, created: 1712847600, updated: 1712847600 });
    assert.equal(result.created_at, '2024-04-11T15:00:00.000Z');
  });

  it('detects and converts millisecond timestamps (INC-003 pattern)', () => {
    const result = transformIncident({ ...base, created: 1713452400000, updated: 1713538800000 });
    assert.equal(result.created_at, '2024-04-18T15:00:00.000Z');
    assert.equal(result.updated_at, '2024-04-19T15:00:00.000Z');
  });

  it('renames created → created_at and updated → updated_at', () => {
    const result = transformIncident({ ...base });
    assert.ok('created_at' in result);
    assert.ok('updated_at' in result);
    assert.ok(!('created' in result));
    assert.ok(!('updated' in result));
  });

  it('includes future-dated records without filtering (INC-020 pattern)', () => {
    const result = transformIncident({ ...base, created: 1811980800, updated: 1811980800 });
    assert.ok(result !== null);
    assert.ok(new Date(result.created_at).getFullYear() > new Date().getFullYear());
  });
});

describe('assignee normalization', () => {
  it('keeps null as null', () => {
    assert.equal(transformIncident({ ...base, assignee: null }).assignee, null);
  });
  it('converts "unassigned" string to null', () => {
    assert.equal(transformIncident({ ...base, assignee: 'unassigned' }).assignee, null);
  });
  it('keeps email assignees as-is', () => {
    assert.equal(transformIncident({ ...base, assignee: 'mchen@company.com' }).assignee, 'mchen@company.com');
  });
  it('keeps username assignees as-is', () => {
    assert.equal(transformIncident({ ...base, assignee: 'agarcia' }).assignee, 'agarcia');
  });
  it('keeps team name assignees as-is', () => {
    assert.equal(transformIncident({ ...base, assignee: 'frontend-team' }).assignee, 'frontend-team');
  });
});

describe('missing / empty fields', () => {
  it('converts empty title to null (INC-015 pattern)', () => {
    assert.equal(transformIncident({ ...base, title: '' }).title, null);
  });
  it('keeps non-empty titles unchanged', () => {
    assert.equal(transformIncident({ ...base, title: 'Real title' }).title, 'Real title');
  });
});

describe('deduplicateIncidents', () => {
  it('removes the duplicate with the higher ID', () => {
    const inc001 = { id: 'INC-001', title: 'Payment gateway timeout in checkout flow', created_at: '2024-04-11T15:00:00.000Z' };
    const inc012 = { id: 'INC-012', title: 'Payment gateway timeout in checkout flow', created_at: '2024-04-11T15:00:00.000Z' };
    const result = deduplicateIncidents([inc001, inc012]);
    assert.equal(result.length, 1);
    assert.equal(result[0].id, 'INC-001');
  });

  it('keeps incidents with the same title but different created_at', () => {
    const a = { id: 'INC-001', title: 'Same title', created_at: '2024-04-11T15:00:00.000Z' };
    const b = { id: 'INC-002', title: 'Same title', created_at: '2024-04-12T15:00:00.000Z' };
    assert.equal(deduplicateIncidents([a, b]).length, 2);
  });

  it('keeps incidents with different titles and same created_at', () => {
    const a = { id: 'INC-001', title: 'Title A', created_at: '2024-04-11T15:00:00.000Z' };
    const b = { id: 'INC-002', title: 'Title B', created_at: '2024-04-11T15:00:00.000Z' };
    assert.equal(deduplicateIncidents([a, b]).length, 2);
  });

  it('produces 19 incidents from the full 20-record legacy set', async () => {
    const { getAllIncidents } = await import('../lib/legacy-api.js');
    const raw = await getAllIncidents();
    const transformed = raw.map(transformIncident);
    const deduped = deduplicateIncidents(transformed);
    assert.equal(deduped.length, 19);
  });
});
