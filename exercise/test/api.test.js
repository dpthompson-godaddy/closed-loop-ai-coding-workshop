import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

async function fetchJSON(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, options);
  return { status: res.status, data: await res.json() };
}

describe('API integration tests', () => {
  const VALID_SEVERITIES = ['critical', 'high', 'medium', 'low', 'unknown'];
  const VALID_STATUSES = ['open', 'in_progress', 'resolved', 'closed', 'wontfix'];
  const ISO_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z$/;

  describe('POST /api/incidents/sync', () => {
    it('triggers sync and returns synced count', async () => {
      const { status, data } = await fetchJSON('/api/incidents/sync', { method: 'POST' });
      assert.equal(status, 200);
      assert.equal(typeof data.synced, 'number');
      assert.equal(data.synced, 19);
    });
  });

  describe('GET /api/incidents', () => {
    it('returns JSON with incidents array', async () => {
      const { status, data } = await fetchJSON('/api/incidents');
      assert.equal(status, 200);
      assert.ok(Array.isArray(data.incidents));
    });

    it('returns 19 unique incidents (no duplicates)', async () => {
      const { data } = await fetchJSON('/api/incidents');
      assert.equal(data.incidents.length, 19);
      const ids = data.incidents.map(i => i.id);
      assert.equal(new Set(ids).size, 19);
    });

    it('all severity values are from the valid set', async () => {
      const { data } = await fetchJSON('/api/incidents');
      for (const incident of data.incidents) {
        assert.ok(VALID_SEVERITIES.includes(incident.severity),
          `Invalid severity "${incident.severity}" on ${incident.id}`);
      }
    });

    it('all status values are from the valid set', async () => {
      const { data } = await fetchJSON('/api/incidents');
      for (const incident of data.incidents) {
        assert.ok(VALID_STATUSES.includes(incident.status),
          `Invalid status "${incident.status}" on ${incident.id}`);
      }
    });

    it('all timestamps are ISO 8601 format', async () => {
      const { data } = await fetchJSON('/api/incidents');
      for (const incident of data.incidents) {
        assert.match(incident.created_at, ISO_REGEX,
          `Invalid created_at "${incident.created_at}" on ${incident.id}`);
        assert.match(incident.updated_at, ISO_REGEX,
          `Invalid updated_at "${incident.updated_at}" on ${incident.id}`);
      }
    });

    it('no incidents have empty titles', async () => {
      const { data } = await fetchJSON('/api/incidents');
      for (const incident of data.incidents) {
        assert.ok(incident.title.length > 0,
          `Empty title on ${incident.id}`);
      }
    });

    it('all incidents have the expected fields', async () => {
      const { data } = await fetchJSON('/api/incidents');
      const requiredFields = ['id', 'title', 'description', 'severity', 'status',
        'created_at', 'updated_at', 'assignee', 'tags', 'source_system', 'has_future_date'];
      for (const incident of data.incidents) {
        for (const field of requiredFields) {
          assert.ok(field in incident, `Missing field "${field}" on ${incident.id}`);
        }
      }
    });

    it('has_future_date is true only for future-dated incidents', async () => {
      const { data } = await fetchJSON('/api/incidents');
      const futureIncidents = data.incidents.filter(i => i.has_future_date);
      assert.ok(futureIncidents.length >= 1, 'Expected at least one future-dated incident');
      for (const incident of futureIncidents) {
        const created = new Date(incident.created_at);
        const updated = new Date(incident.updated_at);
        const now = new Date();
        assert.ok(created > now || updated > now,
          `${incident.id} flagged as future but dates are in the past`);
      }
    });

    it('assignee is string or null (never "unassigned")', async () => {
      const { data } = await fetchJSON('/api/incidents');
      for (const incident of data.incidents) {
        assert.ok(incident.assignee === null || typeof incident.assignee === 'string',
          `Invalid assignee type on ${incident.id}`);
        assert.notEqual(incident.assignee, 'unassigned',
          `Assignee should not be "unassigned" on ${incident.id}`);
      }
    });

    it('INC-012 (the duplicate) is not in the response', async () => {
      const { data } = await fetchJSON('/api/incidents');
      const ids = data.incidents.map(i => i.id);
      assert.ok(!ids.includes('INC-012'), 'INC-012 should be removed as a duplicate of INC-001');
    });
  });

  describe('GET /api/incidents/:id', () => {
    it('returns a single incident by ID', async () => {
      const { status, data } = await fetchJSON('/api/incidents/INC-001');
      assert.equal(status, 200);
      assert.equal(data.id, 'INC-001');
      assert.equal(data.severity, 'critical');
    });

    it('returns 404 for nonexistent ID', async () => {
      const { status } = await fetchJSON('/api/incidents/INC-999');
      assert.equal(status, 404);
    });

    it('returns 404 for the removed duplicate INC-012', async () => {
      const { status } = await fetchJSON('/api/incidents/INC-012');
      assert.equal(status, 404);
    });
  });

  describe('GET /api/incidents/stats', () => {
    it('returns expected shape', async () => {
      const { status, data } = await fetchJSON('/api/incidents/stats');
      assert.equal(status, 200);
      assert.equal(typeof data.total, 'number');
      assert.equal(typeof data.by_severity, 'object');
      assert.equal(typeof data.by_status, 'object');
      assert.equal(typeof data.avg_resolution_hours, 'number');
    });

    it('total matches incident count', async () => {
      const { data: stats } = await fetchJSON('/api/incidents/stats');
      assert.equal(stats.total, 19);
    });

    it('by_severity counts sum to total', async () => {
      const { data: stats } = await fetchJSON('/api/incidents/stats');
      const sum = Object.values(stats.by_severity).reduce((a, b) => a + b, 0);
      assert.equal(sum, stats.total);
    });

    it('by_status counts sum to total', async () => {
      const { data: stats } = await fetchJSON('/api/incidents/stats');
      const sum = Object.values(stats.by_status).reduce((a, b) => a + b, 0);
      assert.equal(sum, stats.total);
    });

    it('by_severity only contains valid keys', async () => {
      const { data: stats } = await fetchJSON('/api/incidents/stats');
      for (const key of Object.keys(stats.by_severity)) {
        assert.ok(VALID_SEVERITIES.includes(key), `Unexpected severity key: ${key}`);
      }
    });

    it('by_status only contains valid keys', async () => {
      const { data: stats } = await fetchJSON('/api/incidents/stats');
      for (const key of Object.keys(stats.by_status)) {
        assert.ok(VALID_STATUSES.includes(key), `Unexpected status key: ${key}`);
      }
    });

    it('avg_resolution_hours is a positive number', async () => {
      const { data: stats } = await fetchJSON('/api/incidents/stats');
      assert.ok(stats.avg_resolution_hours > 0, 'avg_resolution_hours should be positive');
    });
  });
});
