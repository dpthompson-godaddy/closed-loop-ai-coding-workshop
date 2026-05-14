import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { transformIncident } from '../lib/transform.js';

describe('transformIncident', () => {
  const baseRecord = {
    id: 'INC-099',
    title: 'Test incident',
    description: 'A test description',
    severity: 'HIGH',
    status: 'open',
    created: 1712847600,
    updated: 1712934000,
    assignee: 'testuser',
    tags: ['test'],
    source_system: 'pagerduty'
  };

  describe('severity normalization', () => {
    it('maps CRITICAL to critical', () => {
      const result = transformIncident({ ...baseRecord, severity: 'CRITICAL' });
      assert.equal(result.severity, 'critical');
    });

    it('maps P1 to critical', () => {
      const result = transformIncident({ ...baseRecord, severity: 'P1' });
      assert.equal(result.severity, 'critical');
    });

    it('maps HIGH to high', () => {
      const result = transformIncident({ ...baseRecord, severity: 'HIGH' });
      assert.equal(result.severity, 'high');
    });

    it('maps high to high', () => {
      const result = transformIncident({ ...baseRecord, severity: 'high' });
      assert.equal(result.severity, 'high');
    });

    it('maps Low to low', () => {
      const result = transformIncident({ ...baseRecord, severity: 'Low' });
      assert.equal(result.severity, 'low');
    });

    it('maps empty string to unknown', () => {
      const result = transformIncident({ ...baseRecord, severity: '' });
      assert.equal(result.severity, 'unknown');
    });
  });

  describe('status normalization', () => {
    it('maps open to open', () => {
      const result = transformIncident({ ...baseRecord, status: 'open' });
      assert.equal(result.status, 'open');
    });

    it('maps OPEN to open', () => {
      const result = transformIncident({ ...baseRecord, status: 'OPEN' });
      assert.equal(result.status, 'open');
    });

    it('maps In-Progress to in_progress', () => {
      const result = transformIncident({ ...baseRecord, status: 'In-Progress' });
      assert.equal(result.status, 'in_progress');
    });

    it('maps "in progress" to in_progress', () => {
      const result = transformIncident({ ...baseRecord, status: 'in progress' });
      assert.equal(result.status, 'in_progress');
    });

    it('maps resolved to resolved', () => {
      const result = transformIncident({ ...baseRecord, status: 'resolved' });
      assert.equal(result.status, 'resolved');
    });

    it('maps closed to closed', () => {
      const result = transformIncident({ ...baseRecord, status: 'closed' });
      assert.equal(result.status, 'closed');
    });

    it('maps wontfix to wontfix', () => {
      const result = transformIncident({ ...baseRecord, status: 'wontfix' });
      assert.equal(result.status, 'wontfix');
    });
  });

  describe('timestamp conversion', () => {
    it('converts 10-digit seconds to ISO 8601', () => {
      const result = transformIncident({ ...baseRecord, created: 1712847600, updated: 1712934000 });
      assert.equal(result.created_at, new Date(1712847600 * 1000).toISOString());
      assert.equal(result.updated_at, new Date(1712934000 * 1000).toISOString());
    });

    it('converts 13-digit milliseconds to ISO 8601', () => {
      const result = transformIncident({ ...baseRecord, created: 1713452400000, updated: 1713538800000 });
      assert.equal(result.created_at, new Date(1713452400000).toISOString());
      assert.equal(result.updated_at, new Date(1713538800000).toISOString());
    });

    it('flags future dates with has_future_date: true', () => {
      const futureTimestamp = Math.floor(Date.now() / 1000) + 86400 * 365;
      const result = transformIncident({ ...baseRecord, created: futureTimestamp });
      assert.equal(result.has_future_date, true);
    });

    it('sets has_future_date: false for past dates', () => {
      const result = transformIncident({ ...baseRecord, created: 1712847600, updated: 1712934000 });
      assert.equal(result.has_future_date, false);
    });
  });

  describe('assignee normalization', () => {
    it('strips @company.com from email addresses', () => {
      const result = transformIncident({ ...baseRecord, assignee: 'mchen@company.com' });
      assert.equal(result.assignee, 'mchen');
    });

    it('strips @company.com from team emails', () => {
      const result = transformIncident({ ...baseRecord, assignee: 'ops-team@company.com' });
      assert.equal(result.assignee, 'ops-team');
    });

    it('keeps plain usernames as-is', () => {
      const result = transformIncident({ ...baseRecord, assignee: 'jlee' });
      assert.equal(result.assignee, 'jlee');
    });

    it('keeps team names as-is', () => {
      const result = transformIncident({ ...baseRecord, assignee: 'frontend-team' });
      assert.equal(result.assignee, 'frontend-team');
    });

    it('converts null to null', () => {
      const result = transformIncident({ ...baseRecord, assignee: null });
      assert.equal(result.assignee, null);
    });

    it('converts "unassigned" to null', () => {
      const result = transformIncident({ ...baseRecord, assignee: 'unassigned' });
      assert.equal(result.assignee, null);
    });
  });

  describe('title handling', () => {
    it('keeps non-empty titles', () => {
      const result = transformIncident({ ...baseRecord, title: 'Real title' });
      assert.equal(result.title, 'Real title');
    });

    it('replaces empty title with "Untitled incident"', () => {
      const result = transformIncident({ ...baseRecord, title: '' });
      assert.equal(result.title, 'Untitled incident');
    });
  });

  describe('output schema', () => {
    it('returns all expected fields', () => {
      const result = transformIncident(baseRecord);
      assert.ok('id' in result);
      assert.ok('title' in result);
      assert.ok('description' in result);
      assert.ok('severity' in result);
      assert.ok('status' in result);
      assert.ok('created_at' in result);
      assert.ok('updated_at' in result);
      assert.ok('assignee' in result);
      assert.ok('tags' in result);
      assert.ok('source_system' in result);
      assert.ok('has_future_date' in result);
    });

    it('does not include raw timestamp fields', () => {
      const result = transformIncident(baseRecord);
      assert.equal('created' in result, false);
      assert.equal('updated' in result, false);
    });

    it('preserves tags array', () => {
      const result = transformIncident({ ...baseRecord, tags: ['a', 'b'] });
      assert.deepEqual(result.tags, ['a', 'b']);
    });

    it('preserves source_system', () => {
      const result = transformIncident({ ...baseRecord, source_system: 'datadog' });
      assert.equal(result.source_system, 'datadog');
    });
  });
});
