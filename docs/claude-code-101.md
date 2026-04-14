---
marp: true
theme: uncover
class: invert
paginate: true
---

# Claude Code 101

Pre-workshop fundamentals
April 2026

---

## What is Claude Code?

An **agentic coding tool** from Anthropic.
Lives in your terminal, IDE, desktop app, and browser.

You talk to it in plain English. It reads your code, edits files, runs commands, and uses external tools — autonomously.

**Not** autocomplete. **Not** a chatbot. A coding agent that **does work**.

---

## How it works: tools in a loop

```
  ┌──────────────────┐
  │  GATHER CONTEXT   │  Search files, read code
  └────────┬─────────┘
           ▼
  ┌──────────────────┐
  │   TAKE ACTION     │  Edit files, run commands
  └────────┬─────────┘
           ▼
  ┌──────────────────┐
  │     VERIFY        │  Run tests, check output
  └────────┬─────────┘
           ▼
       Done? ─ No ─► Back to top
         │
        Yes ─► Report back
```

---

## The loop in practice

**You say:** "Fix the failing tests"

**Claude does:**
1. Runs the test suite, reads the errors
2. Searches for the relevant source files
3. Edits the code to fix the issue
4. Runs the tests again — if still failing, loops back
5. Reports what it did

Same loop for everything — bug fixes, features, refactors, docs.

---

## What tools does it have?

| Tool | What it does |
|---|---|
| **Read / Edit / Write** | Read, modify, and create files |
| **Search** | Find files by name or content |
| **Bash** | Any shell command — tests, git, builds |
| **Web search** | Look up docs, errors, APIs |
| **MCP tools** | Jira, Confluence, TDL, and more |

---

## CLAUDE.md: persistent instructions

A markdown file that gives Claude **standing instructions** for your project. Loads automatically every session.

**Onboarding docs for your AI pair programmer.**

- How to build and test the project
- Architecture and conventions
- Verification steps and constraints

---

## CLAUDE.md example

```markdown
# CLAUDE.md

## Build & test
- `npm install` to set up
- `npm run dev` starts the dev server on :3000
- `npm test` — all tests must pass

## Conventions
- Express + TypeScript backend
- React frontend in /src/client
- API routes in /src/routes — one file per resource

## Verification
After any code change:
1. Run `npm test`
2. curl localhost:3000/api/health
3. If UI change, screenshot and compare to target
```

---

## CLAUDE.md scope levels

| Scope | Location | Who sees it |
|---|---|---|
| **Project** | `./CLAUDE.md` in repo root | Whole team (checked in) |
| **User** | `~/.claude/CLAUDE.md` | Just you, all projects |
| **Local** | `./CLAUDE.local.md` | Just you, this project |

Run `/init` to auto-generate a starter.
Rule of thumb: **update CLAUDE.md on every PR!**

---

## Skills: on-demand capabilities

Instruction files that extend what Claude can do.
Unlike CLAUDE.md (loaded every session), skills **only load when relevant**.

Invoke with slash commands:

```
/commit       # Smart commit with conventional format
/simplify     # Review code for quality issues
/jira         # Interact with Jira
```

Claude can also trigger them automatically when it recognizes the situation.

---

## Skill example: `/grill-me`

Stress-tests your plans before you write code:

```markdown
---
name: grill-me
description: Interview the user relentlessly about a
  plan or design until reaching shared understanding.
---

Interview me relentlessly about every aspect of this
plan until we reach shared understanding. Walk down each
branch of the design tree one-by-one. For each question,
provide your recommended answer.

Ask the questions one at a time.
```

---

## MCP: connecting to external tools

**MCP (Model Context Protocol)** — an open standard for connecting AI to external services. **USB ports for AI tools.**

Read/create **Jira** tickets, search **Confluence**, query **TDL**, and more.

```
claude mcp add --transport http atlassian <url>
```

Authenticate via `/mcp`. Just **more tools in the loop**.

---

## Key things to know

**It's a conversation.** Start with what you want, then refine. You don't need perfect prompts.

**Permissions.** Claude asks before risky things. Cycle modes with `Shift+Tab`.

**Context matters.** Use `/clear` between unrelated tasks.

**It makes mistakes.** The fix isn't better prompts — it's better **verification tools**. That's what the main workshop is about.

---

## Typical workflow: plan, then build

Don't jump straight to "build me X." Think together first.

**1. Plan** — Use **Plan Mode** (`Shift+Tab`) to keep Claude read-only. It explores the codebase and proposes an approach.

**2. Grill** — Poke holes with `/grill-me` before writing code. Claude walks the decision tree one question at a time:
*"Where does rate limit state live?" "429 with retry-after?"*

---

## Then implement and iterate

**3. Implement** — Switch out of Plan Mode. Claude has full context on what you decided and why. It writes code, runs tests, verifies.

**4. Iterate** — If something's off, steer:
*"Rate limiting should run before auth, not after."*
Claude adjusts.

**Why this works:** Claude is good at generating code. The bottleneck is *deciding what to build*. Separate planning from implementation and both get better.

---

# Next up

**Office hours** — setup help for Claude Code, GoCode, MCP

**Tomorrow** — main workshop on closed-loop development

