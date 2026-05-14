# Workshop Recap & Homework

Follow-up guide for the Closed-Loop Agentic Coding workshop.

---

## Your Practice Week

Pick a real task — a sprint ticket, an internal tool, a manual process worth automating. Use Claude Code for at least **50% of your dev time** this week. Apply the closed-loop pattern: scaffolding first, then build.

**Good picks** have a clear "done" state, can be tested, and are scoped to a week or less.

As you work, track where the loop worked, where it broke, and what scaffolding you wish you'd set up. These observations are the most valuable part.

**Before the follow-up meeting**, complete the survey: [https://forms.office.com/r/tSG7cAKgam](https://forms.office.com/r/tSG7cAKgam). This includes...
- Link to your PR
- What worked and what didn't
- Feedback about the workshop

**At the follow-up**, you'll meet with your team and org AI expert to share learnings, challenges, and what you'd do differently.

---

## What We Covered

### Two core ideas

**Verification loops are how you accelerate.** Give the agent the ability to test its own work — tests, curl, browser screenshots — and it becomes autonomous. Without this, *you* are the verification loop.

**Code is cheap now.** POCs, internal tools, things that used to take a sprint — that's an afternoon. The bottleneck is no longer writing code. It's deciding what to build and defining what "correct" looks like.

### Open loop vs. closed loop

| | Open loop | Closed loop |
|---|---|---|
| **Flow** | You prompt → agent writes → you check → you fix → repeat | You prompt → agent writes → agent checks → agent fixes → done |
| **Bottleneck** | You | The scaffolding |
| **Scales with** | Your time | Your upfront investment in tests and criteria |

The difference isn't the prompt. It's the **environment** you set up before prompting.

### What closes the loop

- **CLAUDE.md** — project context + verification instructions. Tells the agent how to build, test, and verify after every change.
- **Tests** — assertions the agent runs and self-corrects against. "Does the API return 400 when the param is missing?"
- **Lint** — static rules keeping the codebase clean. "No dead code. Files under 200 lines."
- **agent-browser** — visual verification. Screenshot the page, compare to the target design.

### The pattern

Set up the environment first. Then prompt.

1. Define what "correct" looks like (tests, acceptance criteria)
2. Give the agent tools to check its own work (verify script, screenshots)
3. Write your prompt
4. Let it run

**The prompt is the easy part. The scaffolding, and your judgement, is the skill.**

### The TDD connection

This is test-driven development — but the machine runs the red → green → refactor loop. You write the tests. The agent writes the code to pass them. You define "correct." The agent does the work to get there.

### Exercise: Incident Sync

You took a vague requirement and messy legacy data (20 records with inconsistent severity, mixed timestamps, duplicates, missing fields) and turned it into a clean API.

**Session 1** — you defined what "correct" means: acceptance criteria, tests, verification scaffolding.
**Session 2** — fresh session, one prompt, the agent built the implementation against your scaffolding.

The lesson: when the agent gets it wrong, fix the scaffolding — not the code.

---

## Techniques & Tools

An annotated guide to the techniques and tools that make closed-loop development work.

### CLAUDE.md as verification driver

Most people write CLAUDE.md as project context — build commands, architecture notes. That's necessary but not sufficient. The real power is **verification instructions**: telling the agent what to check after every change.

```markdown
## Verification
After any code change:
1. Run `npm test` — all tests must pass
2. Run `npm run verify` — integration checks must pass
3. If UI changed, screenshot the page and compare to target.png
```

Without verification instructions, the agent writes code and reports back. With them, it writes code, checks its work, fixes issues, and *then* reports back.

### Plan before you build

Use **Plan Mode** (`Shift+Tab`) to keep Claude in read-only mode. It explores the codebase, reads relevant files, and proposes an approach — without changing anything.

This matters because the hard part isn't generating code. It's deciding *what* to build. Planning separates the decision-making from the implementation, and both get better.

**When to use it:** New features, unfamiliar codebases, anything where you're not sure how to approach the problem. Switch out of Plan Mode when you're aligned on the approach.

### Skills: reusable capabilities

Skills are instruction files (markdown) that extend what Claude can do. Unlike CLAUDE.md (loaded every session), skills only activate when relevant — invoked via slash commands or triggered automatically.

```
/commit       # Smart commit with conventional format
/simplify     # Review changed code for quality issues
/jira         # Interact with Jira tickets
```

**Adding your own:** Create a `.md` file in `.claude/skills/` with a name, description, and instructions. Claude picks them up automatically. Example — a `/grill-me` skill that stress-tests your plans:

```markdown
---
name: grill-me
description: Interview the user about a plan or design
  until reaching shared understanding.
---

Interview me relentlessly about every aspect of this
plan until we reach shared understanding. Walk down each
branch of the design tree one-by-one. For each question,
provide your recommended answer.

Ask the questions one at a time.
```

**Reference:** Full documentation at [claude.ai/docs/skills](https://docs.anthropic.com/en/docs/claude-code/skills)

### Stress-test with /grill-me

With the skill above installed, run `/grill-me` before implementing to have Claude challenge your design one question at a time:

*"Where does rate limit state live?" → "What happens on 429?" → "Is the retry-after header respected by clients?"*

This catches gaps in your thinking before they become gaps in your code. Cheaper to fix a plan than an implementation.

### Write tests first, let the agent pass them

This is the core technique. Your tests encode your decisions:

- What should the API return for edge cases?
- How should inconsistent data be normalized?
- What's a 400 vs. a 404 vs. a 500?

The agent treats your test suite as its spec. More precise tests → more precise implementation. Vague tests → vague results.

**Tip:** When the one-shot result is wrong, the fix is usually a missing test — not a better prompt.

### agent-browser for visual verification

For UI work, tests alone aren't enough. `agent-browser` lets the agent open a page, take a screenshot, read the accessibility tree, and interact with elements — all from the command line.

Add a target screenshot (`target.png`) to your project. Include a verification step in CLAUDE.md: "Screenshot the page and compare to the target design." The agent visually checks its own work.

**Best for:** Frontend features, dashboard layouts, anything where "does it look right" matters alongside "does it work."

### MCP for real-world context

MCP (Model Context Protocol) connects Claude to external services — Jira, Confluence, TDL. This means the agent can read the actual ticket requirements, search wiki docs for context, and check the tech radar — without you copy-pasting.

**In practice:** Your prompt can say "Read Jira ticket AUTH-22882 for requirements" instead of restating the requirements yourself. The agent pulls the ticket, reads it, and works from the source.

### Fix the scaffolding, not the code

When the agent produces wrong output, resist the urge to manually fix the code. Instead:

1. Identify what went wrong — missing test? Vague acceptance criteria? Verification gap?
2. Fix the scaffolding — add the test, sharpen the criteria, extend the verify script
3. Start a fresh session and re-run

This builds durable infrastructure. The next time you (or anyone) runs the agent against this project, the same mistake won't happen.

### One-shot sessions

When running the implementation pass, start a fresh Claude Code session. Accumulated conversation context from debugging and exploration can confuse the agent — it tries to reconcile old context with new instructions.

A fresh session with good scaffolding (CLAUDE.md, tests, verification) outperforms a long conversation with lots of back-and-forth steering.

### Prompt structure

A good implementation prompt is short because the scaffolding does the heavy lifting:

> Read the Jira ticket AUTH-22882 for requirements. The legacy data is at `/api/legacy/incidents`. Acceptance criteria and verification steps are in CLAUDE.md. Build the sync service and make all tests pass.

That's it. The prompt points to the sources. CLAUDE.md handles verification. Tests define correctness. The agent has everything it needs.

---

## Additional Resources

### Tech Radar / Technical Documentation Library (TDL)

- **Claude Code Tool** — Terminal-based AI coding assistant. [https://tdl.gdcorp.tools/docs/products/ai/agentic-coding/claude](https://tdl.gdcorp.tools/docs/products/ai/agentic-coding/claude)
- **Agentic Coding Technique** — Disciplined approach to AI-assisted development with guardrails for quality and security. [https://tdl.gdcorp.tools/docs/products/ai/agentic-coding/](https://tdl.gdcorp.tools/docs/products/ai/agentic-coding/)
- **Agent Skills Repository** — SKILL.md files that give AI assistants GoDaddy-specific knowledge. [https://tdl.gdcorp.tools/docs/products/ai/agentic-coding/agent-skills/](https://tdl.gdcorp.tools/docs/products/ai/agentic-coding/agent-skills/)

### Slack

- **[#claude-code-development](https://godaddy.enterprise.slack.com/archives/C08SL5SGRL1)** — Channel for discussions and collaboration around Claude Code development.

### External References

- **Claude Code CLI Reference:** [https://code.claude.com/docs/en/cli-reference](https://code.claude.com/docs/en/cli-reference)
- **Claude Code Best Practices Guide:** [https://www.anthropic.com/engineering/claude-code-best-practices](https://www.anthropic.com/engineering/claude-code-best-practices)
- **Scaling Agentic Coding Across Your Organization (PDF):** [https://resources.anthropic.com/hubfs/Scaling%20agentic%20coding%20across%20your%20organization.pdf](https://resources.anthropic.com/hubfs/Scaling%20agentic%20coding%20across%20your%20organization.pdf)
- **Claude Code in Action Course:** [https://anthropic.skilljar.com/claude-code-in-action](https://anthropic.skilljar.com/claude-code-in-action)

### Policy

- **Acceptable Use of Generative AI Tools** — GoDaddy's policy outlining guidelines for the responsible use of generative AI tools. [https://godaddy.service-now.com/now/nav/ui/classic/params/target/kb_view.do%3Fsys_kb_id%3D06269f2f3bb87690b000f4cc73e45ade](https://godaddy.service-now.com/now/nav/ui/classic/params/target/kb_view.do%3Fsys_kb_id%3D06269f2f3bb87690b000f4cc73e45ade)
