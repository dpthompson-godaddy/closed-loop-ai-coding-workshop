import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

const BASE = process.env.BASE_URL || 'http://localhost:3000';

async function get(path) {
  const res = await fetch(`${BASE}${path}`);
  return { status: res.status, body: await res.json() };
}

async function post(path) {
  const res = await fetch(`${BASE}${path}`, { method: 'POST' });
  return { status: res.status, body: await res.json() };
}

const SEVERITY_ENUM = new Set(['critical', 'high', 'low', 'unknown']);
const STATUS_ENUM   = new Set(['open', 'in_progress', 'resolved', 'wontfix']);

describe('GET /api/incidents', () => {
  it('returns 200 with count and incidents array', async () => {
    const { status, body } = await get('/api/incidents');
    assert.equal(status, 200);
    assert.ok(typeof body.count === 'number', 'body.count should be a number');
    assert.ok(Array.isArray(body.incidents), 'body.incidents should be an array');
    assert.equal(body.count, body.incidents.length, 'count should match array length');
  });

  it('returns exactly 19 incidents (20 legacy minus 1 duplicate)', async () => {
    const { body } = await get('/api/incidents');
    assert.equal(body.incidents.length, 19);
    assert.equal(body.count, 19);
  });

  it('all severity values are from the normalized enum', async () => {
    const { body } = await get('/api/incidents');
    for (const inc of body.incidents) {
      assert.ok(SEVERITY_ENUM.has(inc.severity), `"${inc.severity}" on ${inc.id} is not a valid severity`);
    }
  });

  it('all status values are from the normalized enum', async () => {
    const { body } = await get('/api/incidents');
    for (const inc of body.incidents) {
      assert.ok(STATUS_ENUM.has(inc.status), `"${inc.status}" on ${inc.id} is not a valid status`);
    }
  });

  it('all timestamps are valid ISO 8601 strings', async () => {
    const { body } = await get('/api/incidents');
    for (const inc of body.incidents) {
      assert.ok(!isNaN(Date.parse(inc.created_at)), `invalid created_at on ${inc.id}: ${inc.created_at}`);
      assert.ok(!isNaN(Date.parse(inc.updated_at)), `invalid updated_at on ${inc.id}: ${inc.updated_at}`);
    }
  });

  it('millisecond timestamps are normalized — INC-003 created_at is 2024', async () => {
    const { body } = await get('/api/incidents');
    const inc003 = body.incidents.find(i => i.id === 'INC-003');
    assert.ok(inc003, 'INC-003 should exist');
    assert.equal(inc003.created_at, '2024-04-18T15:00:00.000Z');
    assert.equal(inc003.updated_at, '2024-04-19T15:00:00.000Z');
  });

  it('INC-012 is removed as a duplicate of INC-001', async () => {
    const { body } = await get('/api/incidents');
    const ids = body.incidents.map(i => i.id);
    assert.ok(!ids.includes('INC-012'), 'INC-012 should be deduplicated out');
    assert.ok(ids.includes('INC-001'), 'INC-001 should be kept');
  });

  it('INC-015 has null title and unknown severity', async () => {
    const { body } = await get('/api/incidents');
    const inc015 = body.incidents.find(i => i.id === 'INC-015');
    assert.ok(inc015, 'INC-015 should exist');
    assert.equal(inc015.title, null);
    assert.equal(inc015.severity, 'unknown');
  });

  it('null and "unassigned" assignees are both returned as null', async () => {
    const { body } = await get('/api/incidents');
    const inc006 = body.incidents.find(i => i.id === 'INC-006'); // assignee: null
    const inc015 = body.incidents.find(i => i.id === 'INC-015'); // assignee: "unassigned"
    assert.equal(inc006.assignee, null);
    assert.equal(inc015.assignee, null);
  });

  it('each incident has all required fields', async () => {
    const { body } = await get('/api/incidents');
    const required = ['id', 'title', 'description', 'severity', 'status', 'created_at', 'updated_at', 'assignee', 'tags', 'source_system'];
    for (const inc of body.incidents) {
      for (const field of required) {
        assert.ok(field in inc, `${inc.id} is missing field "${field}"`);
      }
    }
  });
});

describe('GET /api/incidents/:id', () => {
  it('returns a normalized incident for a known id', async () => {
    const { status, body } = await get('/api/incidents/INC-001');
    assert.equal(status, 200);
    assert.equal(body.id, 'INC-001');
    assert.equal(body.severity, 'critical');
    assert.equal(body.status, 'resolved');
  });

  it('INC-004 with P1 severity returns critical', async () => {
    const { body } = await get('/api/incidents/INC-004');
    assert.equal(body.severity, 'critical');
  });

  it('returns 404 for an unknown id', async () => {
    const { status } = await get('/api/incidents/INC-999');
    assert.equal(status, 404);
  });

  it('returns 404 for INC-012 (deduplicated)', async () => {
    const { status } = await get('/api/incidents/INC-012');
    assert.equal(status, 404);
  });
});

describe('POST /api/incidents/sync', () => {
  it('returns 200 with synced and duplicates_removed counts', async () => {
    const { status, body } = await post('/api/incidents/sync');
    assert.equal(status, 200);
    assert.ok(typeof body.synced === 'number', 'synced should be a number');
    assert.ok(typeof body.duplicates_removed === 'number', 'duplicates_removed should be a number');
    assert.equal(body.synced, 19);
    assert.equal(body.duplicates_removed, 1);
  });

  it('GET /api/incidents still returns 19 after sync', async () => {
    await post('/api/incidents/sync');
    const { body } = await get('/api/incidents');
    assert.equal(body.count, 19);
  });
});

describe('GET /api/incidents/stats', () => {
  it('returns 200 with required shape', async () => {
    const { status, body } = await get('/api/incidents/stats');
    assert.equal(status, 200);
    assert.ok(typeof body.total === 'number');
    assert.ok(typeof body.count_by_severity === 'object');
    assert.ok(typeof body.count_by_status === 'object');
    assert.ok(typeof body.avg_resolution_time_ms === 'number');
  });

  it('total is 19', async () => {
    const { body } = await get('/api/incidents/stats');
    assert.equal(body.total, 19);
  });

  it('count_by_severity: critical=5, high=10, low=3, unknown=1', async () => {
    const { body } = await get('/api/incidents/stats');
    assert.equal(body.count_by_severity.critical, 5);
    assert.equal(body.count_by_severity.high, 10);
    assert.equal(body.count_by_severity.low, 3);
    assert.equal(body.count_by_severity.unknown, 1);
  });

  it('count_by_status: open=6, in_progress=4, resolved=8, wontfix=1', async () => {
    const { body } = await get('/api/incidents/stats');
    assert.equal(body.count_by_status.open, 6);
    assert.equal(body.count_by_status.in_progress, 4);
    assert.equal(body.count_by_status.resolved, 8);
    assert.equal(body.count_by_status.wontfix, 1);
  });

  it('avg_resolution_time_ms is 86400000 (all resolved incidents span exactly 24h)', async () => {
    const { body } = await get('/api/incidents/stats');
    assert.equal(body.avg_resolution_time_ms, 86400000);
  });

  it('severity counts sum to total', async () => {
    const { body } = await get('/api/incidents/stats');
    const sum = Object.values(body.count_by_severity).reduce((a, b) => a + b, 0);
    assert.equal(sum, body.total);
  });

  it('status counts sum to total', async () => {
    const { body } = await get('/api/incidents/stats');
    const sum = Object.values(body.count_by_status).reduce((a, b) => a + b, 0);
    assert.equal(sum, body.total);
  });
});
