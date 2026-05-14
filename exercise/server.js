import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { getAllIncidents, getIncidentById } from './lib/legacy-api.js';
import { transformIncident } from './lib/transform.js';
import { deduplicateIncidents } from './lib/dedup.js';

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
// New system API
// ---------------------------------------------------------------------------

let syncedIncidents = [];

app.post('/api/incidents/sync', async (_req, res) => {
  try {
    const raw = await getAllIncidents();
    const deduped = deduplicateIncidents(raw);
    syncedIncidents = deduped.map(transformIncident);
    res.json({ synced: syncedIncidents.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/incidents/stats', (_req, res) => {
  if (syncedIncidents.length === 0) {
    return res.status(404).json({ error: 'No incidents synced yet. POST /api/incidents/sync first.' });
  }

  const bySeverity = {};
  const byStatus = {};
  for (const inc of syncedIncidents) {
    bySeverity[inc.severity] = (bySeverity[inc.severity] || 0) + 1;
    byStatus[inc.status] = (byStatus[inc.status] || 0) + 1;
  }

  const resolved = syncedIncidents.filter(i => i.status === 'resolved' || i.status === 'closed');
  let avgResolutionHours = 0;
  if (resolved.length > 0) {
    const totalHours = resolved.reduce((sum, i) => {
      const created = new Date(i.created_at).getTime();
      const updated = new Date(i.updated_at).getTime();
      return sum + (updated - created) / (1000 * 60 * 60);
    }, 0);
    avgResolutionHours = Math.round((totalHours / resolved.length) * 10) / 10;
  }

  res.json({
    total: syncedIncidents.length,
    by_severity: bySeverity,
    by_status: byStatus,
    avg_resolution_hours: avgResolutionHours
  });
});

app.get('/api/incidents/:id', (req, res) => {
  const incident = syncedIncidents.find(i => i.id === req.params.id);
  if (!incident) {
    return res.status(404).json({ error: `Incident ${req.params.id} not found` });
  }
  res.json(incident);
});

app.get('/api/incidents', (_req, res) => {
  res.json({ incidents: syncedIncidents });
});

// ---------------------------------------------------------------------------

app.listen(PORT, () => {
  console.log(`Incident Sync running at http://localhost:${PORT}`);
});
