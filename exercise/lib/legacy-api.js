/**
 * Legacy incident system API helper.
 *
 * Reads from the legacy incidents data file and provides
 * a simple interface for querying incidents.
 *
 * This simulates a read-only legacy system API.
 */

import { readFile } from 'fs/promises';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_PATH = join(__dirname, '..', 'data', 'legacy-incidents.json');

let _cache = null;

/**
 * Load all incidents from the legacy system.
 * @returns {Promise<Array>} Raw legacy incident records
 */
export async function getAllIncidents() {
  if (!_cache) {
    const raw = await readFile(DATA_PATH, 'utf-8');
    _cache = JSON.parse(raw);
  }
  return _cache;
}

/**
 * Get a single incident by ID.
 * @param {string} id - Incident ID (e.g. "INC-001")
 * @returns {Promise<object|null>} The incident, or null if not found
 */
export async function getIncidentById(id) {
  const incidents = await getAllIncidents();
  return incidents.find(inc => inc.id === id) || null;
}
