import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { getAllIncidents, getIncidentById } from './lib/legacy-api.js';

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

// TODO: GET /api/incidents — return transformed, clean incident data
//
// TODO: GET /api/incidents/:id — single transformed incident
//
// TODO: POST /api/incidents/sync — trigger sync from legacy system
//
// TODO: GET /api/incidents/stats — summary statistics
//       (e.g., count by severity, count by status, avg resolution time)

// ---------------------------------------------------------------------------

app.listen(PORT, () => {
  console.log(`Incident Sync running at http://localhost:${PORT}`);
});
