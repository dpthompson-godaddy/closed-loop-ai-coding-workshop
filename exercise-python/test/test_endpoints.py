import pytest
from fastapi.testclient import TestClient
from server import app

client = TestClient(app)

VALID_SEVERITIES = {"critical", "high", "medium", "low", "unknown"}
VALID_STATUSES = {"open", "in_progress", "resolved", "closed", "wontfix", "unknown"}


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------

def test_health():
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


# ---------------------------------------------------------------------------
# GET /api/incidents
# ---------------------------------------------------------------------------

def test_incidents_returns_200():
    r = client.get("/api/incidents")
    assert r.status_code == 200


def test_incidents_shape():
    r = client.get("/api/incidents")
    body = r.json()
    assert "count" in body
    assert "incidents" in body
    assert body["count"] == len(body["incidents"])


def test_incidents_count_is_positive():
    r = client.get("/api/incidents")
    assert r.json()["count"] > 0


def test_incidents_count_lte_legacy():
    legacy_count = client.get("/api/legacy/incidents").json()["count"]
    clean_count = client.get("/api/incidents").json()["count"]
    assert clean_count <= legacy_count


def test_incidents_no_duplicate_ids():
    ids = [i["id"] for i in client.get("/api/incidents").json()["incidents"]]
    assert len(ids) == len(set(ids))


def test_incidents_valid_severities():
    incidents = client.get("/api/incidents").json()["incidents"]
    bad = [i["id"] for i in incidents if i["severity"] not in VALID_SEVERITIES]
    assert bad == [], f"Invalid severities on: {bad}"


def test_incidents_valid_statuses():
    incidents = client.get("/api/incidents").json()["incidents"]
    bad = [i["id"] for i in incidents if i["status"] not in VALID_STATUSES]
    assert bad == [], f"Invalid statuses on: {bad}"


def test_incidents_no_future_dates():
    from datetime import datetime, timezone
    now = datetime.now(timezone.utc).timestamp()
    incidents = client.get("/api/incidents").json()["incidents"]
    future = [
        i["id"] for i in incidents
        if i.get("created_at") and datetime.fromisoformat(i["created_at"]).timestamp() > now
    ]
    assert future == [], f"Future-dated incidents: {future}"


def test_incidents_timestamps_are_iso8601():
    from datetime import datetime
    incidents = client.get("/api/incidents").json()["incidents"]
    for inc in incidents:
        for field in ("created_at", "updated_at"):
            val = inc.get(field)
            if val:
                datetime.fromisoformat(val)  # raises ValueError if invalid


# ---------------------------------------------------------------------------
# GET /api/incidents/{id}
# ---------------------------------------------------------------------------

def test_single_incident_known_id():
    r = client.get("/api/incidents/INC-001")
    assert r.status_code == 200
    assert r.json()["id"] == "INC-001"


def test_single_incident_is_transformed():
    inc = client.get("/api/incidents/INC-001").json()
    assert inc["severity"] in VALID_SEVERITIES
    assert inc["status"] in VALID_STATUSES


def test_single_incident_404_for_unknown():
    r = client.get("/api/incidents/INC-NOTEXIST")
    assert r.status_code == 404


def test_stats_route_not_matched_as_incident_id():
    # Regression: /api/incidents/stats must not be caught by /{incident_id}
    r = client.get("/api/incidents/stats")
    assert r.status_code == 200
    assert "total" in r.json()


# ---------------------------------------------------------------------------
# POST /api/incidents/sync
# ---------------------------------------------------------------------------

def test_sync_returns_200():
    r = client.post("/api/incidents/sync")
    assert r.status_code == 200


def test_sync_response_shape():
    body = client.post("/api/incidents/sync").json()
    for key in ("synced", "duplicates_removed", "future_dated_skipped", "total_legacy"):
        assert key in body, f"Missing key: {key}"


def test_sync_counts_are_consistent():
    body = client.post("/api/incidents/sync").json()
    assert body["synced"] == body["total_legacy"] - body["duplicates_removed"] - body["future_dated_skipped"]


def test_sync_removes_at_least_one_duplicate():
    body = client.post("/api/incidents/sync").json()
    assert body["duplicates_removed"] >= 1


def test_sync_skips_at_least_one_future_dated():
    body = client.post("/api/incidents/sync").json()
    assert body["future_dated_skipped"] >= 1


# ---------------------------------------------------------------------------
# GET /api/incidents/stats
# ---------------------------------------------------------------------------

def test_stats_returns_200():
    r = client.get("/api/incidents/stats")
    assert r.status_code == 200


def test_stats_shape():
    body = client.get("/api/incidents/stats").json()
    for key in ("total", "by_severity", "by_status", "avg_resolution_hours"):
        assert key in body, f"Missing key: {key}"


def test_stats_total_matches_incidents():
    stats_total = client.get("/api/incidents/stats").json()["total"]
    inc_count = client.get("/api/incidents").json()["count"]
    assert stats_total == inc_count


def test_stats_by_severity_values_are_valid():
    by_severity = client.get("/api/incidents/stats").json()["by_severity"]
    assert all(k in VALID_SEVERITIES for k in by_severity)


def test_stats_by_status_values_are_valid():
    by_status = client.get("/api/incidents/stats").json()["by_status"]
    assert all(k in VALID_STATUSES for k in by_status)


def test_stats_severity_counts_sum_to_total():
    body = client.get("/api/incidents/stats").json()
    assert sum(body["by_severity"].values()) == body["total"]


def test_stats_status_counts_sum_to_total():
    body = client.get("/api/incidents/stats").json()
    assert sum(body["by_status"].values()) == body["total"]


def test_stats_avg_resolution_hours_is_positive_or_none():
    avg = client.get("/api/incidents/stats").json()["avg_resolution_hours"]
    assert avg is None or avg > 0
