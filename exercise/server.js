import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { getAllIncidents, getIncidentById } from './lib/legacy-api.js';
import { transformIncident, deduplicateIncidents } from './lib/transform.js';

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

let syncedIncidents = null;
let lastSyncedAt = null;

app.get('/api/incidents', async (_req, res) => {
  try {
    const raw = await getAllIncidents();
    const deduped = deduplicateIncidents(raw);
    const incidents = deduped.map(transformIncident);
    res.json({ count: incidents.length, incidents });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/incidents/stats', async (_req, res) => {
  try {
    const raw = await getAllIncidents();
    const incidents = deduplicateIncidents(raw).map(transformIncident);

    const byStatus = {};
    const bySeverity = {};
    const resolutionTimes = [];

    for (const inc of incidents) {
      byStatus[inc.status] = (byStatus[inc.status] ?? 0) + 1;
      const sev = inc.severity ?? 'unknown';
      bySeverity[sev] = (bySeverity[sev] ?? 0) + 1;

      if ((inc.status === 'resolved' || inc.status === 'closed') && inc.created_at && inc.updated_at) {
        const ms = new Date(inc.updated_at) - new Date(inc.created_at);
        if (ms > 0) resolutionTimes.push(ms);
      }
    }

    const avgResolutionMs = resolutionTimes.length
      ? Math.round(resolutionTimes.reduce((a, b) => a + b, 0) / resolutionTimes.length)
      : null;

    res.json({
      total: incidents.length,
      by_status: byStatus,
      by_severity: bySeverity,
      avg_resolution_hours: avgResolutionMs ? +(avgResolutionMs / 3_600_000).toFixed(1) : null,
      last_synced_at: lastSyncedAt,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/incidents/:id', async (req, res) => {
  try {
    const raw = await getIncidentById(req.params.id);
    if (!raw) return res.status(404).json({ error: `Incident ${req.params.id} not found` });
    res.json(transformIncident(raw));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/incidents/sync', async (_req, res) => {
  try {
    const raw = await getAllIncidents();
    const deduped = deduplicateIncidents(raw);
    const transformed = deduped.map(transformIncident);

    const duplicatesRemoved = raw.length - deduped.length;
    const skipped = transformed.filter(i => !i.title || !i.severity).length;

    syncedIncidents = transformed;
    lastSyncedAt = new Date().toISOString();

    res.json({
      synced_at: lastSyncedAt,
      total_legacy: raw.length,
      duplicates_removed: duplicatesRemoved,
      skipped,
      imported: transformed.length,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Incident Sync running at http://localhost:${PORT}`);
  });
}

export { app };
