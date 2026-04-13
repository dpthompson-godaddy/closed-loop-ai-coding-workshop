# Part 1: Team Activity Dashboard

A web app that shows open PRs across multiple GitHub repos — the view GitHub doesn't give you natively.

## Quick start

```bash
cd part-1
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
- `CLAUDE.md` — project context for AI coding agents
- `verify.sh` — verification script stub

## The challenge

Set up the verification scaffolding (CLAUDE.md, verify.sh, tests) then write one prompt that builds the entire dashboard without follow-up. See `PRODUCT_SPEC.md` for requirements and `CLAUDE.md` for project context.
