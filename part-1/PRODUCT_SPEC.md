# Product Spec: Team Activity Dashboard

A single-page web app that aggregates open GitHub PRs across multiple repos into one view.

## API

### `GET /api/prs?repos=owner/repo1,owner/repo2`

Accepts a comma-separated list of `owner/repo` pairs. Returns a flat JSON array of PR objects.

**Required fields per PR object:**
- `title` — PR title
- `url` — link to the PR on GitHub
- `repo` — `owner/repo` string
- `user` — author's GitHub login
- `created_at` — ISO 8601 timestamp
- `age_days` — integer, days since PR was opened (0 = today)
- `draft` — boolean
- `review_status` — one of: `approved`, `changes_requested`, `review_pending`, `no_reviewers`
- `reviewers` — array of `{ login, state }` objects
- `ci_status` — one of: `passing`, `failing`, `pending`, `unknown` (if available from check runs, otherwise `unknown`)

**Error handling:**
- Missing `repos` param → 400 with `{ "error": "repos parameter is required" }`
- Invalid repo format → 400 with `{ "error": "invalid repo format: <value>" }`
- GitHub API failure for one repo should not fail the entire request — return results for successful repos and include an `errors` array with `{ repo, message }` for failed ones

## Frontend

### Layout
- **Header:** "Team Activity Dashboard" title with a subtitle showing totals: `"24 open — 6 need attention · 2 drafts"`
- **Repo input:** text field with comma-separated `owner/repo` values, a "Load" button, and a sort dropdown (options: "Most PRs first", "Oldest first", "Newest first")
- **Needs Attention section:** highlighted section at the top, only visible when there are PRs that need attention. Red-tinted border.
- **PR cards grouped by repo:** each repo gets a heading with the repo name and count (e.g., `godaddy/tarern — 8 open`). Repos sorted by number of open PRs, descending.

### PR Cards
Each card shows:
- **Title** as a clickable link (blue, `--accent` color)
- **Repo name** in monospace
- **Author** username
- **Age badge:** relative time display — "2h", "3d", "2w", "1mo" (not raw timestamps, not "X days ago")
- **Age indicator:** green left border for < 2 days, yellow for 2–7 days, red for > 7 days. Use CSS classes `age-fresh`, `age-aging`, `age-stale`.
- **Review status badge:**
  - Green "Approved" badge if all reviewers approved
  - Red "Changes requested" badge if any reviewer requested changes
  - Yellow "Review pending" badge if reviewers are assigned but haven't reviewed
  - Gray "No reviewers" badge if no reviewers assigned
- **CI status badge:** green/red/yellow dot or label for passing/failing/pending
- **Draft indicator:** draft PRs render with 50% opacity and a "Draft" label

### Needs Attention Criteria
A PR "needs attention" if ANY of:
- Older than 7 days with no approvals
- Has `changes_requested` review status
- No reviewers assigned and older than 2 days
- CI is failing

Draft PRs are excluded from "Needs Attention."

### Edge Cases
- Repos with zero open PRs: show the repo heading with "0 open PRs", don't hide it
- Single repo: should work the same as multiple
- Page must not have horizontal scroll at 1280px viewport width
- No mock or placeholder data in final output — every card must show real API data
