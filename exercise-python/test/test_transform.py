import pytest
from lib.transform import deduplicate, is_future_dated, transform_incident


def make_legacy(**overrides):
    base = {
        "id": "INC-001",
        "title": "Test incident",
        "description": "Something broke",
        "severity": "HIGH",
        "status": "open",
        "created": 1712847600,
        "updated": 1712934000,
        "assignee": "jsmith@company.com",
        "tags": ["infra"],
        "source_system": "pagerduty",
    }
    base.update(overrides)
    return base


# ---------------------------------------------------------------------------
# Severity normalization
# ---------------------------------------------------------------------------

@pytest.mark.parametrize("raw,expected", [
    ("CRITICAL", "critical"),
    ("critical", "critical"),
    ("P1",       "critical"),
    ("HIGH",     "high"),
    ("high",     "high"),
    ("Low",      "low"),
    ("LOW",      "low"),
    ("P4",       "low"),
    ("",         "unknown"),
    (None,       "unknown"),
    ("garbage",  "unknown"),
])
def test_severity_normalization(raw, expected):
    result = transform_incident(make_legacy(severity=raw))
    assert result["severity"] == expected


# ---------------------------------------------------------------------------
# Status normalization
# ---------------------------------------------------------------------------

@pytest.mark.parametrize("raw,expected", [
    ("open",        "open"),
    ("OPEN",        "open"),
    ("In-Progress", "in_progress"),
    ("in progress", "in_progress"),
    ("in_progress", "in_progress"),
    ("resolved",    "resolved"),
    ("closed",      "closed"),
    ("wontfix",     "wontfix"),
    ("won't fix",   "wontfix"),
    ("",            "unknown"),
    (None,          "unknown"),
])
def test_status_normalization(raw, expected):
    result = transform_incident(make_legacy(status=raw))
    assert result["status"] == expected


# ---------------------------------------------------------------------------
# Timestamp normalization
# ---------------------------------------------------------------------------

def test_timestamp_seconds_to_iso():
    from datetime import datetime, timezone
    result = transform_incident(make_legacy(created=1712847600, updated=1712934000))
    assert result["created_at"] == datetime.fromtimestamp(1712847600, tz=timezone.utc).isoformat()
    assert result["updated_at"] == datetime.fromtimestamp(1712934000, tz=timezone.utc).isoformat()


def test_timestamp_milliseconds_to_iso():
    # INC-003 / INC-011 style — value > 1e10, treated as milliseconds
    from datetime import datetime, timezone
    result = transform_incident(make_legacy(created=1713452400000, updated=1713538800000))
    assert result["created_at"] == datetime.fromtimestamp(1713452400, tz=timezone.utc).isoformat()
    assert result["updated_at"] == datetime.fromtimestamp(1713538800, tz=timezone.utc).isoformat()


def test_timestamp_none():
    result = transform_incident(make_legacy(created=None, updated=None))
    assert result["created_at"] is None
    assert result["updated_at"] is None


# ---------------------------------------------------------------------------
# Assignee normalization
# ---------------------------------------------------------------------------

@pytest.mark.parametrize("raw,expected", [
    ("jsmith@company.com", "jsmith@company.com"),
    ("jlee",              "jlee"),
    ("unassigned",        None),
    ("UNASSIGNED",        None),
    (None,                None),
    ("",                  None),
])
def test_assignee_normalization(raw, expected):
    result = transform_incident(make_legacy(assignee=raw))
    assert result["assignee"] == expected


# ---------------------------------------------------------------------------
# Empty / incomplete records (INC-015 style)
# ---------------------------------------------------------------------------

def test_empty_title_becomes_none():
    result = transform_incident(make_legacy(title=""))
    assert result["title"] is None


def test_empty_severity_becomes_unknown():
    result = transform_incident(make_legacy(severity=""))
    assert result["severity"] == "unknown"


def test_missing_tags_defaults_to_empty_list():
    legacy = make_legacy()
    del legacy["tags"]
    result = transform_incident(legacy)
    assert result["tags"] == []


# ---------------------------------------------------------------------------
# Deduplication
# ---------------------------------------------------------------------------

def test_dedup_removes_exact_duplicate():
    inc1 = transform_incident(make_legacy(id="INC-001", title="Payment timeout", created=1712847600))
    inc2 = transform_incident(make_legacy(id="INC-012", title="Payment timeout", created=1712847600))
    result = deduplicate([inc1, inc2])
    assert len(result) == 1
    assert result[0]["id"] == "INC-001"


def test_dedup_keeps_distinct_incidents():
    inc1 = transform_incident(make_legacy(id="INC-001", title="Incident A", created=1712847600))
    inc2 = transform_incident(make_legacy(id="INC-002", title="Incident B", created=1712848000))
    result = deduplicate([inc1, inc2])
    assert len(result) == 2


# ---------------------------------------------------------------------------
# Future-dated filtering
# ---------------------------------------------------------------------------

def test_future_dated_returns_true_for_far_future():
    # Timestamp well in the future (~2027)
    inc = transform_incident(make_legacy(created=1811980800))
    assert is_future_dated(inc) is True


def test_future_dated_returns_false_for_past():
    inc = transform_incident(make_legacy(created=1712847600))
    assert is_future_dated(inc) is False


def test_future_dated_returns_false_when_no_created_at():
    inc = transform_incident(make_legacy(created=None))
    assert is_future_dated(inc) is False
