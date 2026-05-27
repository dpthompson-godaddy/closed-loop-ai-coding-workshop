import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { getAllIncidents, getIncidentById } from './lib/legacy-api.js';
import { transformIncident, deduplicateIncidents, computeStats, buildStore } from './lib/transform.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(join(__dirname, 'public')));
app.use(express.json());

// ---------------------------------------------------------------------------
// Health check
// ---------------------------------------------------------------------------
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', system: 'incident-sync', timestamp: new Date().toISOString() });
});

// ---------------------------------------------------------------------------
// Legacy system API (pre-built, read-only)
// These endpoints simulate the legacy incident tracking system.
// The data is intentionally messy — that's the point.
// ---------------------------------------------------------------------------

app.get('/api/legacy/incidents', async (_req, res) => {
  try {
    const incidents = await getAllIncidents();
    res.json({ count: incidents.length, incidents });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/legacy/incidents/:id', async (req, res) => {
  try {
    const incident = await getIncidentById(req.params.id);
    if (!incident) {
      return res.status(404).json({ error: `Incident ${req.params.id} not found` });
    }
    res.json(incident);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// New system API — PARTICIPANTS BUILD THESE
// ---------------------------------------------------------------------------

let _store = null;

async function getStore() {
  if (!_store) _store = await buildStore();
  return _store;
}

// /stats must be registered before /:id or Express treats "stats" as an id
app.get('/api/incidents/stats', async (_req, res) => {
  try {
    res.json(computeStats(await getStore()));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/incidents', async (_req, res) => {
  try {
    const incidents = await getStore();
    res.json({ count: incidents.length, incidents });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/incidents/:id', async (req, res) => {
  try {
    const incident = (await getStore()).find(i => i.id === req.params.id);
    if (!incident) return res.status(404).json({ error: `Incident ${req.params.id} not found` });
    res.json(incident);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/incidents/sync', async (_req, res) => {
  try {
    const raw = await getAllIncidents();
    const deduped = deduplicateIncidents(raw.map(transformIncident));
    _store = deduped;
    res.json({ synced: deduped.length, duplicates_removed: raw.length - deduped.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------

app.listen(PORT, () => {
  console.log(`Incident Sync running at http://localhost:${PORT}`);
});
