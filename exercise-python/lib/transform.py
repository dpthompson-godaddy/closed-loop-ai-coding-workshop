"""
Transform messy legacy incident records into a clean, normalized format.
"""

from datetime import datetime, timezone

# ---------------------------------------------------------------------------
# Normalization maps
# ---------------------------------------------------------------------------

_SEVERITY_MAP = {
    "critical": "critical",
    "p1": "critical",
    "p0": "critical",
    "high": "high",
    "p2": "high",
    "medium": "medium",
    "p3": "medium",
    "low": "low",
    "p4": "low",
}

_STATUS_MAP = {
    "open": "open",
    "in-progress": "in_progress",
    "in progress": "in_progress",
    "in_progress": "in_progress",
    "resolved": "resolved",
    "closed": "closed",
    "wontfix": "wontfix",
    "won't fix": "wontfix",
}

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

_NOW_TS = datetime.now(timezone.utc).timestamp()


def _normalize_severity(raw: str | None) -> str:
    if not raw:
        return "unknown"
    return _SEVERITY_MAP.get(raw.lower().strip(), "unknown")


def _normalize_status(raw: str | None) -> str:
    if not raw:
        return "unknown"
    return _STATUS_MAP.get(raw.lower().strip(), "unknown")


def _to_iso(raw_ts: int | float | None) -> str | None:
    if raw_ts is None:
        return None
    # Timestamps > 1e10 are in milliseconds
    if raw_ts > 1e10:
        raw_ts = raw_ts / 1000
    return datetime.fromtimestamp(raw_ts, tz=timezone.utc).isoformat()


def _normalize_assignee(raw: str | None) -> str | None:
    if not raw or raw.lower() == "unassigned":
        return None
    return raw


# ---------------------------------------------------------------------------
# Public transform
# ---------------------------------------------------------------------------

def transform_incident(legacy: dict) -> dict:
    """Return a clean incident dict from a raw legacy record."""
    return {
        "id": legacy["id"],
        "title": legacy.get("title") or None,
        "description": legacy.get("description") or None,
        "severity": _normalize_severity(legacy.get("severity")),
        "status": _normalize_status(legacy.get("status")),
        "assignee": _normalize_assignee(legacy.get("assignee")),
        "created_at": _to_iso(legacy.get("created")),
        "updated_at": _to_iso(legacy.get("updated")),
        "tags": legacy.get("tags") or [],
        "source_system": legacy.get("source_system"),
    }


def is_future_dated(incident: dict) -> bool:
    """Return True if created_at is in the future."""
    created_at = incident.get("created_at")
    if not created_at:
        return False
    ts = datetime.fromisoformat(created_at).timestamp()
    return ts > _NOW_TS


def deduplicate(incidents: list[dict]) -> list[dict]:
    """Remove duplicate incidents, keeping the first occurrence by (title, created_at)."""
    seen: set[tuple] = set()
    result = []
    for inc in incidents:
        key = (inc.get("title"), inc.get("created_at"))
        if key not in seen:
            seen.add(key)
            result.append(inc)
    return result
