# Team Activity Dashboard

A web app that shows a single-page aggregate view of GitHub PRs across multiple repos — the view GitHub doesn't give you natively.

See [AUTH-22881](https://godaddy-corp.atlassian.net/browse/AUTH-22881) for detailed requirements — field formats, badge logic, layout rules, and edge cases.

## Stack

- Node.js + Express backend
- Static HTML/CSS/JS frontend (in `public/`)
- GitHub REST API via helper in `lib/github.js`

## Running

```bash
npm install
npm run dev    # starts server with --watch on port 3000
```

Open http://localhost:3000 to see the dashboard.

## Project structure

```
server.js           — Express server, API routes
lib/github.js       — GitHub API auth + fetch helper
public/index.html   — Dashboard frontend
public/style.css    — Styles (dark theme, PR card classes pre-defined)
verify.sh           — API verification script
```

## GitHub API auth

The `githubFetch` helper in `lib/github.js` handles auth automatically:
1. Checks `GITHUB_TOKEN` env var
2. Falls back to `gh auth token` (GitHub CLI)

No setup needed if `gh` is already authenticated.

## API endpoints

- `GET /api/health` — confirms GitHub auth is working
- `GET /api/prs?repos=owner/repo1,owner/repo2` — **TODO: build this** — returns aggregated open PRs across repos

## Frontend

The CSS in `public/style.css` already defines PR card styles:
- `.pr-card` — card container
- `.pr-card .title` — PR title (blue accent)
- `.pr-card .meta` — metadata line (muted)
- `.pr-card .repo` — repo name (monospace)
- `.age-fresh` — green left border (< 2 days old)
- `.age-aging` — yellow left border (2-7 days)
- `.age-stale` — red left border (> 7 days)

## How to verify

<!-- PARTICIPANTS: Fill this section in during the workshop -->
<!-- The goal: tell the agent how to check its own work automatically -->
<!-- Options: -->
<!--   - Run `npm run verify` (bash verify.sh) to curl API endpoints -->
<!--   - Run `npm test` for automated tests -->
<!--   - Use agent-browser to screenshot localhost:3000 and compare to target -->
