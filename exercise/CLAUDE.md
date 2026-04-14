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

<!-- PARTICIPANTS: Fill this section in -->
<!-- Define what "correct" looks like for your transformed data -->
<!-- Options: -->
<!--   - `npm run verify` — extend verify.sh to check API responses -->
<!--   - `npm test` — write test cases that define expected behavior -->
<!--   - Both is best: tests for logic, verify.sh for integration -->

## Acceptance criteria

<!-- PARTICIPANTS: Define these before writing your prompt -->
<!-- Look at the legacy data first: GET /api/legacy/incidents -->
<!-- What should happen when... -->
<!--   - severity is "CRITICAL" vs "critical" vs "P1" vs ""? -->
<!--   - a timestamp is in seconds vs milliseconds? -->
<!--   - the same incident appears twice from different sources? -->
<!--   - a record has no title or missing fields? -->
<!--   - a timestamp is in the future? -->
<!--   - status is "wontfix" vs "resolved" vs "closed"? -->
<!--   - assignee is an email vs username vs team name vs null? -->

## Edge cases

<!-- PARTICIPANTS: Document your decisions here -->
<!-- The legacy data is messy on purpose. Your tests should encode -->
<!-- your decisions about how to handle each kind of messiness. -->
