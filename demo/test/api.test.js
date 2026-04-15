import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';

const PORT = 3456; // Use non-default port to avoid conflicts
let server;

async function startServer() {
  // Dynamically import the server module after setting PORT
  process.env.PORT = String(PORT);

  const { createServer } = await import('../server.js');

  // If server.js exports a factory, use it; otherwise assume it auto-starts
  if (typeof createServer === 'function') {
    server = createServer();
  }

  // Give the server a moment to bind
  await new Promise(r => setTimeout(r, 500));
}

async function stopServer() {
  if (server && typeof server.close === 'function') {
    await new Promise(resolve => server.close(resolve));
  }
}

const base = `http://localhost:${PORT}`;

async function api(path) {
  const res = await fetch(`${base}${path}`);
  return { status: res.status, data: await res.json() };
}

// --- Health ---

describe('/api/health', () => {
  it('returns status ok with github_user', async () => {
    const { status, data } = await api('/api/health');
    assert.equal(status, 200);
    assert.equal(data.status, 'ok');
    assert.ok(data.github_user, 'should include github_user');
  });
});

// --- Error handling ---

describe('/api/prs error handling', () => {
  it('returns error when repos param is missing', async () => {
    const { status, data } = await api('/api/prs');
    assert.equal(status, 400, 'should return 400');
    assert.ok(data.error, 'should return an error field');
    assert.match(data.error, /required/i, 'error should mention "required"');
  });

  it('returns error for invalid repo format', async () => {
    const { status, data } = await api('/api/prs?repos=not-a-valid-repo');
    assert.equal(status, 400, 'should return 400');
    assert.ok(data.error, 'should return an error field');
  });
});

// --- Response shape (per PRODUCT_SPEC.md) ---

describe('/api/prs response shape', () => {
  it('returns a JSON array for valid repos', async () => {
    const { status, data } = await api('/api/prs?repos=godaddy/tarern');
    assert.equal(status, 200);
    assert.ok(Array.isArray(data), 'response should be an array');
  });

  it('PR objects have all required fields', async () => {
    const { data } = await api('/api/prs?repos=godaddy/tarern');
    if (data.length === 0) return; // no open PRs

    const pr = data[0];
    const required = [
      'title', 'url', 'repo', 'user', 'created_at',
      'age_days', 'draft', 'review_status', 'reviewers'
    ];
    for (const field of required) {
      assert.ok(pr[field] !== undefined, `missing field '${field}'`);
    }
  });

  it('age_days is a non-negative integer', async () => {
    const { data } = await api('/api/prs?repos=godaddy/tarern');
    if (data.length === 0) return;

    const pr = data[0];
    assert.equal(typeof pr.age_days, 'number');
    assert.ok(Number.isInteger(pr.age_days), 'age_days should be an integer');
    assert.ok(pr.age_days >= 0, 'age_days should be non-negative');
  });

  it('draft is a boolean', async () => {
    const { data } = await api('/api/prs?repos=godaddy/tarern');
    if (data.length === 0) return;

    assert.equal(typeof data[0].draft, 'boolean');
  });

  it('review_status is a valid enum', async () => {
    const { data } = await api('/api/prs?repos=godaddy/tarern');
    if (data.length === 0) return;

    const valid = ['approved', 'changes_requested', 'review_pending', 'no_reviewers'];
    for (const pr of data) {
      assert.ok(
        valid.includes(pr.review_status),
        `invalid review_status '${pr.review_status}' — expected one of: ${valid.join(', ')}`
      );
    }
  });

  it('reviewers is an array', async () => {
    const { data } = await api('/api/prs?repos=godaddy/tarern');
    if (data.length === 0) return;

    assert.ok(Array.isArray(data[0].reviewers), 'reviewers should be an array');
  });

  it('repo field is in owner/repo format', async () => {
    const { data } = await api('/api/prs?repos=godaddy/tarern');
    if (data.length === 0) return;

    for (const pr of data) {
      assert.ok(pr.repo.includes('/'), `repo '${pr.repo}' should be in owner/repo format`);
    }
  });
});

// --- Multi-repo behavior ---

describe('/api/prs multi-repo', () => {
  it('returns PRs from multiple repos', async () => {
    const { data } = await api('/api/prs?repos=godaddy/tarern,godaddy/cobhan-go');
    assert.ok(Array.isArray(data));
    // Both repos should be represented (if they have open PRs)
    const repos = [...new Set(data.map(pr => pr.repo))];
    assert.ok(repos.length >= 1, 'should have PRs from at least one repo');
  });

  it('does not fail entirely if one repo errors', async () => {
    // Mix a valid repo with a nonexistent one
    const { status } = await api('/api/prs?repos=godaddy/tarern,godaddy/this-repo-does-not-exist-xyz');
    assert.equal(status, 200, 'should still return 200 with partial results');
  });
});
