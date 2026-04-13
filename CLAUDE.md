# AI Workshop: Closed-Loop Agentic Coding

Multi-part workshop teaching engineers to build verification loops for autonomous AI coding.

## Repo structure

```
SETUP.md        — pre-workshop setup (Claude Code, gh, MCP servers, agent-browser)
README.md       — workshop overview
part-1/         — Exercise: Team Activity Dashboard (GitHub PR aggregator)
```

Each part is a self-contained project with its own `package.json`, `CLAUDE.md`, and verification tooling. `cd` into the part directory, run `npm install`, and go.

## Setup

See [SETUP.md](SETUP.md) for all pre-workshop setup instructions.

## Adding new parts

Create a new directory (e.g., `part-2/`) with its own `package.json`, `CLAUDE.md`, and `verify.sh`. Keep each exercise self-contained.
