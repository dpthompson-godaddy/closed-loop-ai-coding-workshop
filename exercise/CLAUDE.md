# Incident Sync Service

An API that syncs incident data from a messy legacy system into a clean, normalized format.

See [AUTH-22882](https://godaddy-corp.atlassian.net/browse/AUTH-22882) for the business context and requirements.

## Stack

- Node.js + Express backend
- Static HTML/CSS/JS frontend (in `public/`)
- Legacy data served from `data/legacy-incidents.json` via helper in `lib/legacy-api.js`

## Running

```bash
npm ci
npm run dev    # starts server with --watch on port 3000
```

## Project structure

```
server.js                   — Express server, legacy mock routes (pre-built), new API routes (TODO)
lib/legacy-api.js           — Legacy data reader (pre-built)
data/legacy-incidents.json  — Raw legacy incident data (read-only, do not modify)
public/index.html           — Status page
verify.sh                   — Verification script
test/                       — Test directory (node --test)
```

## Pre-built endpoints (do not modify)

- `GET /api/health` — server status
- `GET /api/legacy/incidents` — raw legacy data (all records)
- `GET /api/legacy/incidents/:id` — single legacy record

## Participant endpoints (TODO — build these)

- `GET /api/incidents` — transformed, clean incident data
- `GET /api/incidents/:id` — single transformed incident
- `POST /api/incidents/sync` — trigger sync from legacy
- `GET /api/incidents/stats` — summary statistics

## How to verify

```bash
npm test        # unit + integration tests (node --test test/)
npm run verify  # shell integration checks against running server
```

Both must pass. Tests for logic; verify.sh for API shape and data quality.

## Acceptance criteria

### Clean incident schema

Each transformed incident has exactly these fields:

| Field | Type | Notes |
|-------|------|-------|
| `id` | string | Unchanged from legacy |
| `title` | string \| null | Empty string → `null` |
| `description` | string | Unchanged |
| `severity` | enum | See normalization below |
| `status` | enum | See normalization below |
| `created_at` | ISO 8601 string | Millisecond timestamps divided by 1000 first |
| `updated_at` | ISO 8601 string | Same normalization |
| `assignee` | string \| null | `null` and `"unassigned"` → `null` |
| `tags` | string[] | Unchanged |
| `source_system` | string | Unchanged |

### Severity normalization → `"critical" | "high" | "low" | "unknown"`

| Legacy value | Normalized |
|---|---|
| `CRITICAL`, `critical` | `critical` |
| `P1` | `critical` |
| `HIGH`, `high` | `high` |
| `Low`, `low`, `LOW` | `low` |
| `""` or unrecognized | `unknown` |

### Status normalization → `"open" | "in_progress" | "resolved" | "wontfix"`

| Legacy value | Normalized |
|---|---|
| `open`, `OPEN` | `open` |
| `In-Progress`, `in progress`, `in-progress` | `in_progress` |
| `resolved` | `resolved` |
| `closed` | `resolved` |
| `wontfix` | `wontfix` |

### Timestamp normalization

- If raw value > `1_000_000_000_000` (13+ digits): milliseconds — divide by 1000
- Otherwise: seconds
- Output as ISO 8601 string (e.g. `"2024-04-11T15:00:00.000Z"`)
- Future-dated timestamps: include the record unchanged

### Assignee normalization

- `null` → `null`
- `"unassigned"` → `null`
- Email, username, team name: keep as-is

### Deduplication

- Detect duplicates by matching `title` + `created_at` (after normalization)
- Keep the record with the lower ID; discard the higher one
- INC-001 and INC-012 are the same incident — keep INC-001, discard INC-012
- Result: **19 incidents** (not 20)

### Endpoint: `GET /api/incidents`

Returns `{ count: 19, incidents: [...] }` — all records normalized and deduplicated.

### Endpoint: `GET /api/incidents/:id`

Returns a single normalized incident. Returns 404 if not found.
INC-012 was deduplicated and must return 404.

**Important:** register `/api/incidents/stats` before `/api/incidents/:id` in Express or "stats" will be treated as an ID.

### Endpoint: `POST /api/incidents/sync`

Re-reads legacy data and refreshes the in-memory store. Returns:
```json
{ "synced": 19, "duplicates_removed": 1 }
```

### Endpoint: `GET /api/incidents/stats`

Returns:
```json
{
  "total": 19,
  "count_by_severity": { "critical": 5, "high": 10, "low": 3, "unknown": 1 },
  "count_by_status": { "open": 6, "in_progress": 4, "resolved": 8, "wontfix": 1 },
  "avg_resolution_time_ms": 86400000
}
```

`avg_resolution_time_ms` = mean of `(updated_at - created_at)` in ms for `resolved` incidents only.

## Edge cases

| Record | Issue | Decision |
|--------|-------|----------|
| INC-003, INC-011 | `created`/`updated` are in milliseconds (13 digits) | Divide by 1000 before converting |
| INC-004 | `severity: "P1"` | Map to `critical` |
| INC-007 | `status: "OPEN"` | Normalize to `open` |
| INC-009 | `status: "wontfix"` | Keep as `wontfix` — do not map to resolved |
| INC-015 | `title: ""`, `severity: ""` | `title` → `null`, `severity` → `unknown` |
| INC-020 | `created: 1811980800` (year 2027, future) | Include the record; do not filter or clamp |
| INC-001 vs INC-012 | Same title + same created timestamp, different source systems | Keep INC-001 (lower ID), discard INC-012 |
