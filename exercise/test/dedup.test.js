import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { deduplicateIncidents } from '../lib/dedup.js';

describe('deduplicateIncidents', () => {
  it('returns all records when no duplicates exist', () => {
    const input = [
      { id: 'INC-001', title: 'First', description: 'Desc 1', created: 1000 },
      { id: 'INC-002', title: 'Second', description: 'Desc 2', created: 2000 }
    ];
    const result = deduplicateIncidents(input);
    assert.equal(result.length, 2);
  });

  it('removes duplicates with same title + description + created timestamp', () => {
    const input = [
      { id: 'INC-001', title: 'Same', description: 'Same desc', created: 1000, source_system: 'pagerduty' },
      { id: 'INC-002', title: 'Different', description: 'Other', created: 2000, source_system: 'jira' },
      { id: 'INC-003', title: 'Same', description: 'Same desc', created: 1000, source_system: 'jira' }
    ];
    const result = deduplicateIncidents(input);
    assert.equal(result.length, 2);
  });

  it('keeps the record with the lower ID', () => {
    const input = [
      { id: 'INC-005', title: 'Dup', description: 'Dup desc', created: 1000, source_system: 'jira' },
      { id: 'INC-002', title: 'Dup', description: 'Dup desc', created: 1000, source_system: 'pagerduty' }
    ];
    const result = deduplicateIncidents(input);
    assert.equal(result.length, 1);
    assert.equal(result[0].id, 'INC-002');
  });

  it('handles the known duplicate: INC-001 and INC-012', () => {
    const input = [
      {
        id: 'INC-001',
        title: 'Payment gateway timeout in checkout flow',
        description: 'Users seeing 504 errors when submitting payment. Stripe webhook not responding within 30s window.',
        created: 1712847600,
        source_system: 'pagerduty'
      },
      {
        id: 'INC-012',
        title: 'Payment gateway timeout in checkout flow',
        description: 'Users seeing 504 errors when submitting payment. Stripe webhook not responding within 30s window.',
        created: 1712847600,
        source_system: 'jira'
      }
    ];
    const result = deduplicateIncidents(input);
    assert.equal(result.length, 1);
    assert.equal(result[0].id, 'INC-001');
  });

  it('does not consider records with same title but different timestamps as duplicates', () => {
    const input = [
      { id: 'INC-001', title: 'Same title', description: 'Same desc', created: 1000 },
      { id: 'INC-002', title: 'Same title', description: 'Same desc', created: 2000 }
    ];
    const result = deduplicateIncidents(input);
    assert.equal(result.length, 2);
  });

  it('returns empty array for empty input', () => {
    const result = deduplicateIncidents([]);
    assert.equal(result.length, 0);
  });
});
