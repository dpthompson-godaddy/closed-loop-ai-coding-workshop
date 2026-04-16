---
marp: true
theme: uncover
class: invert
paginate: true
---

# Closed-Loop Agentic Coding

AI Workshop
Q2 2026

---

# Two ideas

**1. Verification loops are how you accelerate**
Give the agent the ability to test its own work — tests, curl, browser screenshots — and it becomes autonomous.

Without this, *you* are the verification loop.

**2. Code is cheap now**
POCs, internal tools, things that used to take a sprint — that's an afternoon.

---

# Open loop vs closed loop

**Open loop** (how most people use AI today)
You prompt → agent writes code → *you* check it → you fix it → repeat

**Closed loop** (what we're teaching today)
You prompt → agent writes code → *agent* checks it → agent fixes it → done

The difference isn't just the prompt. It's the **environment**.

---

# What closes the loop?

**CLAUDE.md** — project context + verification instructions
*"After any change, run the verify script, run tests, screenshot the page"*

**Tests** — assertions the agent can run and self-correct against
*"Does the API return 400 when the param is missing?"*

**Lint** — static rules that keep the codebase clean
*"Remove dead code. Keep file lengths under 200 lines"*

**agent-browser** — visual verification
*"Screenshot the page and compare to the target design"*

---

# Demo: simple verification loop

Build a Github PR dashboard, with scaffolding
- CLAUDE.md with verification instructions
- Tests defining expected behavior
- verify.sh checking API response shape
- Target screenshot for visual comparison

I kicked off the agent earlier. Let's check in on it.

---

# The pattern

**Set up the environment first. Then prompt.**
1. Define what "correct" looks like (tests, acceptance criteria)
2. Give the agent tools to check its own work (verify script, screenshots)
3. Write your prompt
4. Let it run

The prompt is the easy part. The scaffolding, and your judgement, is the skill.

---

# Wait... isn't this TDD?

**Test-Driven Development:** write tests that define correct behavior *before* writing the implementation. Then write code until the tests pass.

Yes, it is! But now the machine runs the red→green→refactor loop, and has more verification tools.

You write the tests. The agent writes the code to pass them.
You define "correct." The agent does the work to get there.

---
# Today's exercise: Incident Sync

A vague requirement + messy legacy data. Your job:

**Session 1 — Close the loop** (~20 min)
Explore the data. Define acceptance criteria. Write tests. Build the verification scaffolding. *Use AI for this too.*

**Session 2 — One-shot it** (~5 min)
Fresh session. One prompt. No follow-up.

If it doesn't work — fix the scaffolding, not the code.

---

# The data is messy on purpose

`GET /api/legacy/incidents` — 20 records, real-world chaos:

- Severity: `CRITICAL`, `high`, `P1`, `""`
- Timestamps: seconds vs milliseconds, one in the future
- Status: `resolved`, `In-Progress`, `OPEN`, `wontfix`
- Duplicates from different source systems
- Missing fields

**You decide** what "clean" means. Your tests are the spec.

---

# Go build

```
cd closed-loop-ai-coding-workshop/exercise
npm run dev
```

Jira ticket: **AUTH-22882** — the vague requirement, read this with your setup agent session.
`CLAUDE.md` — fill in verification + acceptance criteria
`test/` — write tests encoding your decisions
`verify.sh` — extend beyond the health check

---

# Check your work

From the repo root:

```bash
bash exercise-verifier/check.sh
```

This isn't a grade — it's a sanity check.

See `exercise-verifier/CHECKLIST.md` for the full list.

---

# Next week: bring a real problem
**Next week** — dedicate at least 50% of your time to building with Claude Code.

Pick something real:
- A sprint task.
- An internal tool your team keeps wishing existed
- A manual process that should be automated

Apply what you learned today. Scaffolding first, then build. You'll share learnings and struggles with your team next week.
