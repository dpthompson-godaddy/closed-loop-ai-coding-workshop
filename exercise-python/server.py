from datetime import datetime, timezone
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles

from lib.legacy_api import get_all_incidents, get_incident_by_id

app = FastAPI()

# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------

@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "system": "incident-sync",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


# ---------------------------------------------------------------------------
# Legacy system API (pre-built, read-only)
# These endpoints simulate the legacy incident tracking system.
# The data is intentionally messy — that's the point.
# ---------------------------------------------------------------------------

@app.get("/api/legacy/incidents")
async def legacy_incidents():
    incidents = await get_all_incidents()
    return {"count": len(incidents), "incidents": incidents}


@app.get("/api/legacy/incidents/{incident_id}")
async def legacy_incident(incident_id: str):
    incident = await get_incident_by_id(incident_id)
    if incident is None:
        raise HTTPException(status_code=404, detail=f"Incident {incident_id} not found")
    return incident


# ---------------------------------------------------------------------------
# New system API — PARTICIPANTS BUILD THESE
# ---------------------------------------------------------------------------

# TODO: GET /api/incidents — return transformed, clean incident data
#
# TODO: GET /api/incidents/{id} — single transformed incident
#
# TODO: POST /api/incidents/sync — trigger sync from legacy system
#
# TODO: GET /api/incidents/stats — summary statistics
#       (e.g., count by severity, count by status, avg resolution time)

# ---------------------------------------------------------------------------

# Serve static files last so API routes take precedence
app.mount("/", StaticFiles(directory=Path(__file__).parent / "public", html=True), name="static")
