# Incident Sync Service (Python / FastAPI)

AI Workshop exercise: transform messy legacy incident data into a clean API.

## Quick start

```bash
uv sync
uv run uvicorn server:app --reload --port 3000
```

Open http://localhost:3000 — you should see the health check page.

## The challenge

This is a two-session exercise. Use AI for both — but keep them separate.

### Session 1: Set up the verification loop

Read [AUTH-22882](https://godaddy-corp.atlassian.net/browse/AUTH-22882) for the business context. Explore the legacy data at `/api/legacy/incidents`. Then use Claude Code to help you:

1. **Define** what "clean" means — write acceptance criteria and verification instructions in `CLAUDE.md`
2. **Test** your definitions — write tests in `test/` that encode your decisions
3. **Scaffold** verification — extend `verify.sh` to check your API responses

This is the hard part. You're deciding what "correct" looks like and giving the agent the tools to verify it. Take your time here.

### Session 2: One-shot the implementation

Start a **fresh Claude Code session** (`/clear` or new terminal). Write one prompt that builds the entire sync layer — and let the agent do it without follow-up. The scaffolding from Session 1 is what makes this possible: the agent has tests to run, a verify script to check, and acceptance criteria to follow.

If it doesn't work on the first try, don't fix the code — go back and fix the scaffolding.

## Commands

| Command | Description |
|---|---|
| `uv sync` | Install dependencies |
| `uv run uvicorn server:app --reload --port 3000` | Start dev server (port 3000) |
| `uv run pytest` | Run tests |
| `bash verify.sh` | Run verification checks |
