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
- `PRODUCT_SPEC.md` — detailed requirements for what to build
- `CLAUDE.md` — project context with verification instructions
- `verify.sh` — full verification script
- `test/api.test.js` — API test suite
- `target.png` — screenshot of the finished dashboard
- `demo-prompt.txt` — the one-shot prompt for the demo

## Demo flow

1. **Naive approach:** Prompt Claude Code cold with no scaffolding. Show how you become the verification loop — manually checking output, fixing errors, re-prompting.
2. **Add the loop:** Show the CLAUDE.md verification section, verify.sh, agent-browser screenshot comparison. Re-prompt and let the agent self-correct.
