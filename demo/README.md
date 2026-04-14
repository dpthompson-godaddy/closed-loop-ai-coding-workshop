# Demo: Team Activity Dashboard

Facilitator live demo — builds a multi-repo GitHub PR dashboard to show the difference between naive prompting and closed-loop development.

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:3000 — you should see a health check page showing your GitHub username.

Requires GitHub auth — either `GITHUB_TOKEN` env var or `gh auth login`.

## What's here

- Express server with `/api/health` endpoint (working)
- GitHub API auth helper (`lib/github.js`)
- Static frontend with dark theme and pre-defined PR card CSS classes
- [AUTH-22881](https://godaddy-corp.atlassian.net/browse/AUTH-22881) — detailed requirements (Jira)
- `CLAUDE.md` — project context for AI coding agents
- `verify.sh` — verification script stub

## Demo flow

1. **Naive approach:** Prompt Claude Code cold with no scaffolding. Show how you become the verification loop — manually checking output, fixing errors, re-prompting.
2. **Add the loop:** Show the CLAUDE.md verification section, verify.sh, agent-browser screenshot comparison. Re-prompt and let the agent self-correct.
