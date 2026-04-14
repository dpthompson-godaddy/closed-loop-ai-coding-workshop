# Part 2: Incident Sync

Transform messy legacy incident data into a clean, normalized API.

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:3000 — you should see the health check page.

## The challenge

Read [AUTH-22882](https://godaddy-corp.atlassian.net/browse/AUTH-22882) for the business context. Explore the legacy data at `/api/legacy/incidents`. Then:

1. **Define** what "clean" means — write acceptance criteria in `CLAUDE.md`
2. **Test** your definitions — write tests in `test/` before building
3. **Scaffold** verification — extend `verify.sh` to check your API
4. **Build** — write one prompt and let the agent implement it

## Commands

| Command | What it does |
|---------|-------------|
| `npm run dev` | Start server with file watching |
| `npm test` | Run test suite |
| `npm run verify` | Run verification script |
