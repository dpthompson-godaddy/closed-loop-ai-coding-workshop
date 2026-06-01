from datetime import datetime, timezone
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles

from lib.legacy_api import get_all_incidents, get_incident_by_id
from lib.transform import deduplicate, is_future_dated, transform_incident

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

@app.get("/api/incidents")
async def incidents():
    legacy = await get_all_incidents()
    cleaned = [transform_incident(r) for r in legacy]
    cleaned = deduplicate(cleaned)
    cleaned = [inc for inc in cleaned if not is_future_dated(inc)]
    return {"count": len(cleaned), "incidents": cleaned}


@app.post("/api/incidents/sync")
async def sync_incidents():
    legacy = await get_all_incidents()
    cleaned = [transform_incident(r) for r in legacy]
    total_legacy = len(cleaned)
    cleaned = deduplicate(cleaned)
    after_dedup = len(cleaned)
    cleaned = [inc for inc in cleaned if not is_future_dated(inc)]
    return {
        "synced": len(cleaned),
        "duplicates_removed": total_legacy - after_dedup,
        "future_dated_skipped": after_dedup - len(cleaned),
        "total_legacy": total_legacy,
    }


@app.get("/api/incidents/stats")
async def incident_stats():
    legacy = await get_all_incidents()
    cleaned = [transform_incident(r) for r in legacy]
    cleaned = deduplicate(cleaned)
    cleaned = [inc for inc in cleaned if not is_future_dated(inc)]

    by_severity: dict[str, int] = {}
    by_status: dict[str, int] = {}
    resolution_times: list[float] = []

    for inc in cleaned:
        by_severity[inc["severity"]] = by_severity.get(inc["severity"], 0) + 1
        by_status[inc["status"]] = by_status.get(inc["status"], 0) + 1
        if inc["status"] in ("resolved", "closed") and inc["created_at"] and inc["updated_at"]:
            created = datetime.fromisoformat(inc["created_at"])
            updated = datetime.fromisoformat(inc["updated_at"])
            resolution_times.append((updated - created).total_seconds() / 3600)

    avg_resolution_hours = (
        round(sum(resolution_times) / len(resolution_times), 2) if resolution_times else None
    )

    return {
        "total": len(cleaned),
        "by_severity": by_severity,
        "by_status": by_status,
        "avg_resolution_hours": avg_resolution_hours,
    }


@app.get("/api/incidents/{incident_id}")
async def incident(incident_id: str):
    legacy = await get_incident_by_id(incident_id)
    if legacy is None:
        raise HTTPException(status_code=404, detail=f"Incident {incident_id} not found")
    return transform_incident(legacy)

# ---------------------------------------------------------------------------

# Serve static files last so API routes take precedence
app.mount("/", StaticFiles(directory=Path(__file__).parent / "public", html=True), name="static")
