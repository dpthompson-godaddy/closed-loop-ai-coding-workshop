"""
Legacy incident system API helper.

Reads from the legacy incidents data file and provides
a simple interface for querying incidents.

This simulates a read-only legacy system API.
"""

import json
from pathlib import Path

_DATA_PATH = Path(__file__).parent.parent / "data" / "legacy-incidents.json"
_cache: list | None = None


async def get_all_incidents() -> list:
    """Load all incidents from the legacy system."""
    global _cache
    if _cache is None:
        _cache = json.loads(_DATA_PATH.read_text(encoding="utf-8"))
    return _cache


async def get_incident_by_id(incident_id: str) -> dict | None:
    """Get a single incident by ID (e.g. 'INC-001'), or None if not found."""
    incidents = await get_all_incidents()
    return next((inc for inc in incidents if inc["id"] == incident_id), None)
