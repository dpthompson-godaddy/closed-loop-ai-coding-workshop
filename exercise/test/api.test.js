import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
const { app } = await import('../server.js');

let server;
let base;

before(() => new Promise(resolve => {
  server = app.listen(0, () => {
    base = `http://localhost:${server.address().port}`;
    resolve();
  });
}));

after(() => new Promise(resolve => server.close(resolve)));

async function get(path) {
  const res = await fetch(`${base}${path}`);
  return { status: res.status, body: await res.json() };
}

async function post(path) {
  const res = await fetch(`${base}${path}`, { method: 'POST' });
  return { status: res.status, body: await res.json() };
}

describe('GET /api/incidents', () => {
  it('returns 200 with count and incidents array', async () => {
    const { status, body } = await get('/api/incidents');
    assert.equal(status, 200);
    assert.ok(Array.isArray(body.incidents));
    assert.equal(body.count, body.incidents.length);
  });

  it('count is less than legacy (deduplication applied)', async () => {
    const { body: legacy } = await get('/api/legacy/incidents');
    const { body } = await get('/api/incidents');
    assert.ok(body.count < legacy.count);
  });

  it('all severity values are from the canonical set', async () => {
    const { body } = await get('/api/incidents');
    const valid = new Set(['critical', 'high', 'medium', 'low', 'unknown', null]);
    for (const inc of body.incidents) {
      assert.ok(valid.has(inc.severity), `unexpected severity "${inc.severity}" on ${inc.id}`);
    }
  });

  it('all status values are from the canonical set', async () => {
    const { body } = await get('/api/incidents');
    const valid = new Set(['open', 'in_progress', 'resolved', 'closed', 'wont_fix', null]);
    for (const inc of body.incidents) {
      assert.ok(valid.has(inc.status), `unexpected status "${inc.status}" on ${inc.id}`);
    }
  });

  it('all timestamps are ISO 8601', async () => {
    const { body } = await get('/api/incidents');
    const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
    for (const inc of body.incidents) {
      if (inc.created_at) assert.match(inc.created_at, iso, `bad created_at on ${inc.id}`);
      if (inc.updated_at) assert.match(inc.updated_at, iso, `bad updated_at on ${inc.id}`);
    }
  });

  it('no duplicate IDs', async () => {
    const { body } = await get('/api/incidents');
    const ids = body.incidents.map(i => i.id);
    assert.equal(ids.length, new Set(ids).size);
  });
});

describe('GET /api/incidents/:id', () => {
  it('returns the correct incident', async () => {
    const { status, body } = await get('/api/incidents/INC-001');
    assert.equal(status, 200);
    assert.equal(body.id, 'INC-001');
  });

  it('returns normalized fields', async () => {
    const { body } = await get('/api/incidents/INC-001');
    assert.equal(body.severity, 'critical');
    assert.equal(body.status, 'resolved');
    assert.match(body.created_at, /^\d{4}-\d{2}-\d{2}T/);
  });

  it('returns 404 for unknown ID', async () => {
    const { status, body } = await get('/api/incidents/INC-NOTREAL');
    assert.equal(status, 404);
    assert.ok(body.error);
  });

  it('/stats is not treated as an id', async () => {
    const { status } = await get('/api/incidents/stats');
    assert.equal(status, 200);
  });
});

describe('POST /api/incidents/sync', () => {
  it('returns 200 with sync summary', async () => {
    const { status, body } = await post('/api/incidents/sync');
    assert.equal(status, 200);
    assert.ok(body.synced_at);
    assert.ok(typeof body.total_legacy === 'number');
    assert.ok(typeof body.duplicates_removed === 'number');
    assert.ok(typeof body.imported === 'number');
  });

  it('imported count equals transformed incident count', async () => {
    const { body: sync } = await post('/api/incidents/sync');
    const { body: incidents } = await get('/api/incidents');
    assert.equal(sync.imported, incidents.count);
  });

  it('total_legacy - duplicates_removed = imported', async () => {
    const { body } = await post('/api/incidents/sync');
    assert.equal(body.total_legacy - body.duplicates_removed, body.imported);
  });

  it('synced_at is a valid ISO timestamp', async () => {
    const { body } = await post('/api/incidents/sync');
    assert.doesNotThrow(() => new Date(body.synced_at).toISOString());
  });
});

describe('GET /api/incidents/stats', () => {
  it('returns 200 with total, by_status, by_severity', async () => {
    const { status, body } = await get('/api/incidents/stats');
    assert.equal(status, 200);
    assert.ok(typeof body.total === 'number');
    assert.ok(typeof body.by_status === 'object');
    assert.ok(typeof body.by_severity === 'object');
  });

  it('total matches /api/incidents count', async () => {
    const [{ body: stats }, { body: list }] = await Promise.all([
      get('/api/incidents/stats'),
      get('/api/incidents'),
    ]);
    assert.equal(stats.total, list.count);
  });

  it('by_status counts sum to total', async () => {
    const { body } = await get('/api/incidents/stats');
    const sum = Object.values(body.by_status).reduce((a, b) => a + b, 0);
    assert.equal(sum, body.total);
  });

  it('by_severity counts sum to total', async () => {
    const { body } = await get('/api/incidents/stats');
    const sum = Object.values(body.by_severity).reduce((a, b) => a + b, 0);
    assert.equal(sum, body.total);
  });

  it('avg_resolution_hours is a number or null', async () => {
    const { body } = await get('/api/incidents/stats');
    assert.ok(body.avg_resolution_hours === null || typeof body.avg_resolution_hours === 'number');
  });
});
