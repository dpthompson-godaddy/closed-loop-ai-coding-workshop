# Incident Sync Service

An API that syncs incident data from a messy legacy system into a clean, normalized format.

See [AUTH-22882](https://godaddy-corp.atlassian.net/browse/AUTH-22882) for the business context and requirements.

## Stack

- Node.js + Express backend
- Static HTML/CSS/JS frontend (in `public/`)
- Legacy data served from `data/legacy-incidents.json` via helper in `lib/legacy-api.js`

## Running

```bash
npm install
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
npm test          # unit tests for transform and dedup logic
npm run verify    # end-to-end checks against running server (start with npm run dev first)
```

Both must pass. Tests verify logic in isolation; verify.sh checks the live API responses.

## Acceptance criteria

### Transformed incident schema

Every incident returned by `GET /api/incidents` must have this shape:

```json
{
  "id": "INC-001",
  "title": "string (never empty)",
  "description": "string",
  "severity": "critical|high|medium|low|unknown",
  "status": "open|in_progress|resolved|closed|wontfix",
  "created_at": "2024-04-11T17:00:00.000Z",
  "updated_at": "2024-04-12T17:00:00.000Z",
  "assignee": "string|null",
  "tags": ["array", "of", "strings"],
  "source_system": "string",
  "has_future_date": false
}
```

### Normalization rules

**Severity** (always lowercase):
- `CRITICAL`, `P1` → `critical`
- `HIGH`, `high` → `high`
- `Low`, `low` → `low`
- Empty string or missing → `unknown`

**Status** (always lowercase, underscored):
- `open`, `OPEN` → `open`
- `In-Progress`, `in progress` → `in_progress`
- `resolved` → `resolved`
- `closed` → `closed`
- `wontfix` → `wontfix`

**Timestamps**:
- 10-digit numbers (seconds since epoch) → ISO 8601 UTC string
- 13-digit numbers (milliseconds since epoch) → ISO 8601 UTC string
- Detection: if value > 9999999999, treat as milliseconds

**Assignee**:
- Email addresses → strip `@company.com` domain (e.g. `mchen@company.com` → `mchen`)
- `null` → `null`
- `"unassigned"` → `null`
- Team names and usernames → keep as-is

**Title**:
- Empty string → `"Untitled incident"`

**Future dates**:
- If `created_at` or `updated_at` is after the current time → set `has_future_date: true`
- Otherwise → `has_future_date: false`
- The incident is still included in results (not dropped)

### Deduplication

- Duplicates are identified by matching: same `title` + same `description` + same `created` timestamp
- When duplicates are found, keep the record with the **lower ID** (lexicographic)
- The legacy data has 20 records; after dedup there should be **19 unique incidents**

### Stats endpoint

`GET /api/incidents/stats` returns:

```json
{
  "total": 19,
  "by_severity": { "critical": 4, "high": 7, "low": 3, "unknown": 1 },
  "by_status": { "open": 4, "in_progress": 3, "resolved": 6, "closed": 2, "wontfix": 1 },
  "avg_resolution_hours": <number>
}
```

- `avg_resolution_hours`: average of `(updated_at - created_at)` for incidents with status `resolved` or `closed`, in hours (rounded to 1 decimal place)
- Counts must reflect the deduplicated set

### Sync endpoint

`POST /api/incidents/sync` pulls from legacy, transforms, deduplicates, stores in memory, and returns `{ "synced": 19 }`.

### Implementation structure

- Transformation logic goes in `lib/transform.js` (exports `transformIncident(raw)`)
- Deduplication logic goes in `lib/dedup.js` (exports `deduplicateIncidents(incidents)`)
- Routes are added in `server.js` below the TODO comments

## Edge cases

| Case | Decision |
|------|----------|
| INC-001 vs INC-012 (same incident, different sources) | Keep INC-001, discard INC-012 |
| INC-015 (empty title, empty severity) | Title → "Untitled incident", severity → "unknown" |
| INC-020 (future timestamp ~2027) | Include, flag `has_future_date: true` |
| INC-003, INC-011 (millisecond timestamps) | Detect via length > 10 digits, divide by 1000 before converting |
| Assignee `null` (INC-006, INC-019) | Keep as `null` |
| Assignee `"unassigned"` (INC-015) | Convert to `null` |
| Assignee email `ops-team@company.com` | Strip domain → `ops-team` |
| Status `"wontfix"` (INC-009) | Keep as `wontfix` (valid terminal state) |
