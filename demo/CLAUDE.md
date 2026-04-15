# Team Activity Dashboard

A web app that shows a single-page aggregate view of GitHub PRs across multiple repos — the view GitHub doesn't give you natively.

See `PRODUCT_SPEC.md` for detailed requirements — field formats, badge logic, layout rules, and edge cases.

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
test/api.test.js    — Automated API tests (node --test)
target.png          — Screenshot of target design (what the finished dashboard looks like)
.claude/skills/     — Agent-browser skill for browser automation
```

## Agent-browser

This project includes the [agent-browser](https://github.com/vercel-labs/agent-browser) skill for visual verification. The agent-browser CLI lets you open pages, take screenshots, inspect accessibility trees, and interact with web UIs — all from the command line.

Setup (one-time):
```bash
npm install -g agent-browser
agent-browser install   # downloads Chrome for Testing
```

Key commands for this project:
```bash
agent-browser open http://localhost:3000          # open the dashboard
agent-browser screenshot screenshot.png --full    # full-page screenshot
agent-browser snapshot -i                         # accessibility tree with refs
agent-browser close                               # close browser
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

After every code change, run through this checklist to confirm everything works:

1. **Start the server** (if not already running):
   ```bash
   npm run dev
   ```
   The server runs on http://localhost:3000 with `--watch`, so it auto-restarts on file changes.

2. **Run the API verification script**:
   ```bash
   npm run verify
   ```
   This runs `bash verify.sh`, which curls `/api/health` and `/api/prs` and checks response shape, field presence, and array structure. Fix any failures before moving on.

3. **Run automated tests**:
   ```bash
   npm test
   ```
   Uses Node's built-in test runner (`node --test test/`). Tests spin up the server, hit endpoints, and verify responses programmatically.

4. **Visual check with agent-browser**:
   ```bash
   agent-browser open http://localhost:3000 && agent-browser screenshot screenshot.png --full
   ```
   Compare the screenshot against the target design in `target.png`. The dashboard should match the layout, card structure, and dark theme shown in the target. Use `agent-browser snapshot` to inspect the accessibility tree if you need to check specific elements.

Keep iterating until all four checks pass.

## GitHub REST API reference

The backend uses `githubFetch` from `lib/github.js` for all GitHub API calls. Do not call `fetch` directly — always use the helper so auth is handled automatically.

### List pull requests

```
GET /repos/{owner}/{repo}/pulls
```

Key query params:
- `state` — `open` (default), `closed`, `all`
- `sort` — `created`, `updated`, `popularity`, `long-running`
- `direction` — `asc` or `desc`
- `per_page` — max 100

Response fields that matter:
- `title` — PR title
- `html_url` — link to the PR on GitHub
- `user.login` — author's GitHub username
- `user.avatar_url` — author's avatar
- `created_at` — ISO 8601 timestamp
- `updated_at` — ISO 8601 timestamp
- `requested_reviewers` — array of user objects (empty = no reviewers assigned)
- `draft` — boolean, whether PR is a draft
- `head.ref` — source branch name
- `base.ref` — target branch name
- `labels` — array of label objects

Example using the helper:
```js
const prs = await githubFetch('/repos/godaddy/tarern/pulls?state=open&per_page=100');
```

### Get pull request reviews

```
GET /repos/{owner}/{repo}/pulls/{pull_number}/reviews
```

Returns an array of review objects. Key fields:
- `user.login` — reviewer username
- `state` — `APPROVED`, `CHANGES_REQUESTED`, `COMMENTED`, `PENDING`, `DISMISSED`
- `submitted_at` — ISO 8601 timestamp

Example:
```js
const reviews = await githubFetch(`/repos/godaddy/tarern/pulls/${pr.number}/reviews`);
```

### Usage pattern for aggregating across repos

```js
const repos = ['godaddy/tarern', 'godaddy/other-repo'];
const allPrs = await Promise.all(
  repos.map(repo => githubFetch(`/repos/${repo}/pulls?state=open&per_page=100`))
);
// Flatten, enrich with repo name, fetch reviews per PR
```
