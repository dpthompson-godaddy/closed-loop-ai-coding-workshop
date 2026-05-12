# Facilitator Guide: Closed-Loop AI Coding Workshop

This guide covers all three sessions of the training. It's a runbook — timing landmarks, what to say, what to watch for, and how to handle common situations. Slides are in `workshop-slides.md` and `claude-code-101.md`; this guide is the facilitation layer on top.

---

## Overview

| Session | When | Duration | Group size | Facilitators |
|---------|------|----------|------------|-------------|
| Office Hours | Scheduled 2x per week | 60 min | 20-40 people<br>*May be from different teams | At least:<br>• 1 Engineer<br>• 1 L&D<br><br>Additional Engineers can join if they'd like |
| Workshop | Day 1 | 90 min | 20-25 people<br>*All from the same org | At least:<br>• 1 Engineer<br>• 1 L&D<br><br>Additional Engineers can join if they'd like |
| Follow-up | 1 week later | 30 min | 20-25 people<br>*Same group as workshop | At least:<br>• 1 Engineer<br>• 1 L&D<br><br>Additional Engineers can join if they'd like |

Participants should be from the same org, ideally the same 3-6 teams. They'll meet again in the follow-up as a team, so shared context matters.

**Co-facilitator role:** The Engineering facilitator presents and drives the session. The L&D facilitator watches chat, fields questions, and helps call on people during the exercise. This is not optional for the workshop — the split attention is real.

---

## Facilitator Prep

### Before Office Hours

| Engineering | L&D |
|-------------|-----|
| Have the Gocode setup guide URL ready: https://tdl.gdcorp.tools/docs/products/ai/agentic-coding/claude/how-to-set-up-claude-code | Send reminder to team Slack channel with Office Hours dates and times, as well as sign-up links |
| Know the common setup issues (npm/artifactory, MCP auth — see troubleshooting appendix) | |
| Test your own MCP connections (Atlassian, TDL) — tokens expire every ~24 hours | |

### Before Workshop

| Engineering | L&D |
|-------------|-----|
| Kick off the demo agent 5+ minutes before the session starts. In `demo/`, run `npm run dev`, then start a Claude Code session and paste `demo-prompt.txt`. Let it run — you'll show it mid-presentation. | Follow up with any participants whose pre-work (setup, pre-survey, Claude 101 video) is incomplete 1 day before workshop session |
| Have the exercise repo cloned and `npm run dev` running in `exercise/` | Have the slides ready (`workshop-slides.html`) or the markdown open |
| Open the Jira ticket AUTH-22882 in a browser tab (participants will need it) | Prepare your participant list — you'll call on people by name |
| Have `exercise-verifier/check.sh` ready to demo at the end | |

### Before Follow-up (1 week later)

| Engineering | L&D |
|-------------|-----|
| Review who attended the workshop | Follow up with any participants whose homework (recap materials, post-survey) is incomplete 1 day before follow-up session |
| Review post-survey responses<br>• Have 3-4 probing questions ready (see Part 3 below) | Send post-survey responses to Engineering lead |
| Prepare your participant list — you'll call on people by name | |

---

## Part 1: Office Hours

### Structure

| Time | Activity | Led By |
|------|----------|--------|
| 0:02 - 0:05 | Welcome, context setting, Learning Plan overview | L&D |
| 0:05 - 0:60 | Open Q&A + setup help | Engineering |

### Opening (3 min)

Set the frame for the learning plan:

> "You should have 2 invites on your calendar: one for Claude Code: Closed-Loop Dev, this is the 90-minute hands-on workshop, and one for Claude Code: Team Follow Up, this is a 30-minute session held 1 week following the workshop. If anyone is missing either invite, drop it into chat."

> "Today is optional setup help. As a reminder, your set up must be complete before attending your 90-minute hands-on workshop. Feel free to drop once you're set up — or stay and listen to other questions."

> "Are there any questions about the overall Claude Code series before we go to Q&A?"

**Transition: L&D hand-off to Engineering**

### Open Q&A + Setup Help (55 min)

**Common questions you'll get** (with answers from prior sessions):

**"How do I choose between models (Opus vs Sonnet)?"**
- Hard question, you have to experiment. Default to the most powerful model for planning. Use cheaper models for token-intensive tasks like log analysis.
- "Try both on the same task and compare. You can throw away work and try a different model."

**"Are there token/spending limits?"**
- GoCode API key default: $300/month per key. No hard limits currently.
- Salary perspective: "If this makes you 25% more effective, the token spend is worth it."

**"What about sensitive data / PII?"**
- GoCode models use zero data retention by default (SDM mode)
- Still be careful with PII. Have it write scripts/queries that you run, rather than feeding it DB connection strings.
- "Use your judgment as an engineer. Think about what could go wrong, just like when running any script."

**"How often should I update CLAUDE.md?"**
- Continuously. PR comments often contain feedback about architecture, patterns, conventions. If the agent made mistakes, encode that learning.

**Setup troubleshooting:** See appendix at the end of this doc.

---

## Claude Code 101 (Pre-Work Video)

This content is covered in the Claude 101 pre-work video in GoLearn. Main points are summarized below to recap as needed if questions come up.

**What is Claude Code:**
- Emphasize: "Not autocomplete. Not a chatbot. An agent that does work."
- Analogy: "Think about what you'd ask a junior engineer to do — read the code, understand the task, make the change, test it. That's what the agent does."

**Tools loop:**
- The gather → act → verify → loop diagram is the core mental model
- "This is probabilistic, not deterministic. Same prompt might give different results."

**CLAUDE.md:**
- Analogy: "Onboarding docs for your AI pair programmer."
- "Every session, you summon a new being into existence with no memory. CLAUDE.md is what it reads first."
- Emphasize continuous improvement: "Update it on every PR. If the agent made a mistake because it was missing context, encode that learning."

**Skills:**
- Show the `/grill-me` example — participants may use this in the workshop
- "Package things you find yourself doing repeatedly."

**MCP:**
- Analogy: "USB ports for AI tools."
- Show that Jira/Confluence/TDL are available
- "This is just more tools in the loop."

**Plan → Grill → Implement → Iterate:**
- "Don't jump to 'build me X.' Separate planning from implementation — both get better."
- "The bottleneck is deciding what to build, not generating code."

---

## Part 2: Workshop (90 min)

This is the main event. The session is roughly 20 min presentation + 60 min hands-on exercise + 10 min wrap-up — but the exercise is highly interactive, not silent coding.

### Timeline

| Time | Activity | Led By |
|------|----------|--------|
| 0:02 | Opening: Set expectations | L&D |
| 0:04 | Present Slides: Two ideas + open/closed loop | L&D |
| 0:07 | Present Slides: What closes the loop | L&D |
| 0:09 | Demo: check in on running agent | Engineering |
| 0:14 | Present Slides: The pattern, TDD connection | L&D |
| 0:17 | Present Slides: Exercise intro | L&D |
| 0:20 | Silent work: 10 minute timer | Individual Work |
| 0:30 | First screen-share check-in | Engineering |
| 0:35-0:70 | Alternating work + check-ins | Engineering |
| 0:70 | Check your work | Engineering |
| 0:75 | Show and tell | Engineering |
| 0:85 | Wrap-up + homework | Engineering |

### Opening (2 min)

This sets the entire tone. Hit these beats:

> "This is the first session of our Claude Code series to help people grow their skills in agentic coding. This is focused on Claude Code because the CLI modality forces a new way of thinking, but the concepts apply to any agentic tool — Cursor agents, Codex, VS Code agents, whatever you prefer."

> "I'll talk for about 15 minutes, but then the bulk of the session is a hands-on exercise. Don't worry about taking notes or screenshots as I share the slides—you'll get all of this information + your homework expectations as a follow up in GoLearn after this session. Once we get past the presentation, I encourage you to turn on your cameras as you're working."

> "I will be calling on folks to share their screen and talk through what they're doing. We'll try to make this lively — we're not going to sit on a call silently. There are so many different ways to approach these problems, and the more we talk about how we do it, the better."

**Why this matters:** Pre-announcing screen-shares normalizes being called on. People are less surprised and more prepared. It also signals that this isn't a passive webinar.

### Presentation (13 min)

Walk through `workshop-slides.md`. The slides are sparse by design — your narration adds the depth.

**Slide: Two ideas**
- Verification loops → acceleration. "Give the agent the ability to test its own work. Without this, you are the verification loop, and you're the bottleneck."
- Code is cheap. "POCs, internal tools — things that used to take a sprint, that's an afternoon. If you're choosing between three approaches, have three agents go implement each one, look at the results, throw it all away, and take what you learned."

**Slide: Open vs closed loop**
- "Open loop is probably how most people use AI today. You prompt, agent writes code, you check it, you fix it, repeat."
- "Closed loop: you prompt, agent writes code, agent checks it, agent fixes it. The difference isn't just the prompt — it's the environment."

**Slide: What closes the loop**
- Walk through each: CLAUDE.md, tests, lint, agent-browser
- "These are all tools the agent can use to verify its own work."

**Transition: L&D hand-off to Engineering**

**Slide: Demo**
- Switch to the demo agent session you kicked off before the meeting
- Walk through what it did: "It wrote code, ran the tests, took a screenshot, compared to the target, saw something off, made a change, re-checked."
- Point out specific tool calls in the trace
- "That ran for about 5 minutes. Without the verification loop, I'd have been going back and forth checking screenshots and describing what I wanted."

**Key transition after demo:**

> "Notice we set up tests, a verify script, and a target screenshot before asking the agent to build anything. The prompt is the easy part. The scaffolding — defining what correct looks like — that's the hard part. That's always been the hard part of our jobs. What are the acceptance criteria? What do the tests look like? But once you define that, you can give the agent the tools to check its own work, and let it run."

**Transition: Engineering hand-off to L&D**

**Slide: TDD connection**

> "You might be thinking — isn't this just TDD? Yeah, it kind of is. The difference is you're delegating the red-green-refactor loop to the agent, and you potentially have more verification tools — not just unit tests, but visual checks, API validation, integration scripts."

### Exercise Launch (3 min)

**Slide: Today's exercise**

> "Vague requirement plus messy data. Your job: session one, close the loop — explore the data, define acceptance criteria, write tests, build the scaffolding. Use the AI for this too. Session two, fresh session, one prompt, no follow-up."

> "If it doesn't work — fix the scaffolding, not the code."

**Slide: The data is messy on purpose**

Briefly walk through the chaos: mixed severities, inconsistent timestamps, duplicates, missing fields.

> "You decide what 'clean' means. Your tests are the spec."

**Slide: Go build**

> "CD into the exercise folder, npm run dev. Read the Jira ticket AUTH-22882 — that's the vague requirement. The CLAUDE.md has blank sections for you to fill in. The test directory is empty. verify.sh only checks the health endpoint. Your job is to build up that scaffolding."

Exercise files: https://github.com/gdcorp-engineering/closed-loop-ai-coding-workshop/tree/main/exercise

**Then:**

> "Take 10 minutes to get oriented. I'll start calling on people after that."

**Transition: L&D to set a 10-minute timer for individual work. Engineering Lead will pick up when the timer ends.**

### Facilitating the Exercise (60 min)

This is the most important section of the guide. The exercise is where learning happens, and the facilitation makes the difference.

#### The first 10 minutes: let people explore

Don't intervene too early. People need time to read the README, start their server, hit the legacy API. Resist the urge to check in — silence is fine here. Set a Teams meeting timer for 10 minutes.

If someone asks a question in chat, the co-facilitator handles it.

#### First check-in (~10 min in)

Break the silence:

> "All right, hopefully you've had a bit of time to explore. I want to make this interactive — I'm going to call on a few folks to share what they're thinking, how they're approaching the problem. Feel free to keep working in the background."

**How to pick someone:** By name, casually. "Let's start with [Name] — could you share your screen and talk through how you're thinking about the problem?"

Don't ask for volunteers first — you'll get silence. Call on someone directly but warmly.

#### What to ask during screen-shares

Adapt to what phase they're in:

**If exploring data:**
- "What have you found so far? What looks messy?"
- "How are you thinking about what 'clean' means for this data?"

**If writing tests/scaffolding:**
- "What are you encoding in these tests? What decisions did they capture?"
- "How will the agent know if its implementation is correct?"

**If in planning mode:**
- "What did the plan come back with? Does it match how you'd approach it?"
- "Did you push back on anything in the plan?"

**If implementing:**
- "Is it running your tests? Is it using verify.sh?"
- "Where did it make assumptions you didn't expect?"

**If something failed:**
- "What do you think went wrong? Where did it make bad assumptions?"
- "Did you need more guidance in the scaffolding, or was the prompt unclear?"
- Do NOT say "that's wrong." Ask what they think happened.

#### Handling common situations

**Someone moved to implementation quickly:**
This is fine — some people work fast, or prefer to iterate on scaffolding after seeing what the agent produces. Ask what they've seen so far:

> "How's it going? Is the agent using your tests and verify script? What surprised you?"

If their scaffolding was minimal, the result will likely show it. That's a learning moment, not a failure — let them discover it.

**Someone's implementation went wrong:**
This is the most valuable moment to share with the group. If the person is open to it, ask them to screenshare. Don't frame it as failure — frame it as data.

> "Thank you for sharing that. I love seeing this because it shows where the scaffolding had gaps. The work is still hard — spending time up front to get the specification locked down is more fruitful than just throwing a prompt out there."

> "The fix isn't to debug the code — it's to throw it away, go back, improve the tests and acceptance criteria, and try again. Code is cheap."

If someone did skip scaffolding entirely and it shows, connect the dots gently:

> "This is a great example of why the scaffolding matters. The agent made a bunch of reasonable-looking choices, but they weren't your choices. Without tests defining what 'correct' means, it's guessing."

**Someone is using an interesting technique (grill-me, plan mode, asking Claude to prompt Claude):**
Name the technique explicitly so others hear it.

> "I love that — you're asking Claude to generate the prompt for the implementation session. Using Claude to prompt Claude is a great technique."

> "That last sentence in your prompt — 'present me with options and ask me clarifying questions where needed' — that's a great mechanism for refining your spec."

> "You used subagents - why? What makes subagents a helpful tool for you?"

**Someone is stuck or silent when called on:**
Don't dwell. Quick check:

> "No worries. Are you still exploring, or are you stuck on something specific?"

If stuck, offer a concrete next step: "Try hitting the legacy API endpoint and having Claude analyze the data quality issues." Then move on.

**Quiet group overall:**
Use the raise-hand feature to get a status check without individual pressure:

> "Quick — use the raise hand feature. Who has moved to the implementation phase? Raise your hand if you've started to have the agent actually write code."

This tells you who's ahead (good screen-share candidates for implementation tips) and who might need help.

#### Pacing the check-ins

- Aim for 4-6 screen-shares across the exercise
- Each share: 3-5 minutes (share + questions)
- Mix of phases: 2-3 during scaffolding, 2-3 during implementation
- Between shares: "Keep working, I'll check in again in a few minutes."
- Push toward implementation around 35-40 min in: "If you haven't started the implementation phase yet, now's a good time. You can always go back and improve your scaffolding."

#### Key phrases to reinforce throughout

- **"Code is cheap."** Say this when someone's agonizing over implementation details. The scaffolding is what matters.
- **"Fix the scaffolding, not the code."** Say this when someone's debugging implementation output.
- **"Our jobs are still important."** Say this when the agent produces something impressive. "You still have to read the plan, understand it, use your judgment, direct it."
- **"The environment is what makes autonomy work, not the prompt."** The core thesis. Return to it.

**Engineering to restart slide show for slides 11 + 12.**

### Check Your Work (5 min)

> "Before we wrap up, run the sanity checker from the repo root: `bash exercise-verifier/check.sh`"

> "This isn't a grade — it's a sanity check. Some failures might be deliberate design choices. The real question is whether your own tests and verify script caught the same things. If check.sh caught something your tests didn't — that's a test you should have written."

**Expect the severity false positive.** The checker flags `high` as a raw legacy string, but many agents reasonably normalize severity to `high` (e.g., `critical / high / medium / low`). The checker can't distinguish between the raw legacy `high` and a deliberately normalized `high`. This comes up in almost every session — someone will notice and call it out. When they do, lean into it:

> "Good catch. That's a real false positive — your agent chose `high` as a valid normalized value, and the checker can't tell the difference. This is actually a great illustration of the fuzzy world we live in. Even your verification tools can get things wrong. The question is: did your tests define what the valid severities are? If so, your scaffolding is more correct than the checker."

This is a good moment to reinforce that the checker is a blunt sanity check, not the spec — their tests are the spec.

### Show and Tell (10 min)

Ask 2-3 people to screenshare their results. Steer toward:

- What acceptance criteria did you define?
- What tests did you write? Did the agent pass on the first try?
- Where did the agent go wrong — scaffolding problem or prompt problem?

This is where participants learn from each other's different approaches to severity mapping, dedup, error handling.

### Wrap-up (5 min)

Recap the pattern:

> "The loop of giving the agent tools to check its own work — tests, verify scripts, screenshots — is what matters. This was a toy exercise, but the pattern applies to real work."

Bridge to homework:

> "Next week, dedicate at least half your time to building with Claude Code. Pick something real — a sprint task, an internal tool your team keeps wishing existed, a manual process that should be automated. Apply what you learned: scaffolding first, then build."

> "Your Learning Plan in GoLearn has a recap of the homework expectations on this slide. It also includes the key points we covered today and additional techniques to keep building. There's also a link to a post-survey where you'll share what you learned and submit links to your PRs. The post-survey must be completed before the follow-up session."

> "You'll meet with your team next week to share what you did. Be prepared to talk about what worked and what didn't."

---

## Part 3: Follow-up Session (30 min)

This is a team-level discussion, not a presentation. The facilitator guides conversation and connects what people share back to the closed-loop concepts.

### Structure

| Time | Activity | Led By |
|------|----------|--------|
| 0:02 | Quick framing | Engineering |
| 0:04 | Round-robin sharing<br>Discussion / common themes | Engineering |
| 0:25 | Next steps | Engineering |

### Opening (2 min)

> "This is the follow-up from last week's workshop. The idea is to share what you tried, what worked, what didn't, and learn from each other. Who wants to start?"

If silence: call on someone directly. "Bea, you mentioned working on [X] last week — how'd it go?"

### Facilitating the sharing (20 min)

Each person gets 5-8 minutes. After they share, ask 1-2 probing questions, then invite others to comment before moving on.

**Good probing questions:**

- "You mentioned testing manually — did you think about any way to let Claude verify the changes itself?" (connects back to closed-loop)
- "Did you use planning mode for that? How did it go?"
- "What would you do differently next time?"
- "Did the scaffolding from the workshop carry over, or did you find yourself doing something different on real work?"

**When someone shares a good technique:**
Let it breathe. Ask others: "Anyone else have thoughts on that?" Peer-to-peer exchange is more valuable than facilitator commentary.

**When someone shares a blocker:**
Help problem-solve briefly, but also invite the team: "Has anyone else hit this? How'd you work around it?"

Common blockers from prior sessions:
- Windows VM limitations (MCP, browser tools don't work)
- Can't give Claude DB credentials → suggest: export data locally, use synthetics, have Claude write queries you run manually
- Unsure about PII/sensitive data → "Use your judgment. Have it write scripts you run, not feed it connection strings. Dev/test read-only is generally reasonable, but discuss with your team."

**When someone didn't try it:**
Don't make it awkward. "No worries — was there a specific blocker, or did the week just get away from you?" Offer to pair with them or suggest a small starter task.

### Wrapping up (5 min)

Pull out common themes:
- What worked across the group?
- What patterns are people adopting?
- What needs more support?

Close with: "Keep going. The goal is for this to become how you work, not a one-time exercise."

---

## Appendix: Troubleshooting

### npm install failures

**Symptom:** `npm install` fails with auth errors despite having an `.npmrc`

**Cause:** Stale artifactory credentials in `.npmrc` overriding the public npm registry. The workshop repo uses public npm packages only.

**Fix:** Comment out the artifactory registry and credential lines in `~/.npmrc`:
```
# registry=https://artifactory.example.com/...
# //artifactory.example.com/:_authToken=...
```

Then retry `npm install`.

### TDL MCP command fails

**Symptom:** `claude mcp add` errors about `--scope` or `--transport` options

**Fix:**
- Check Claude Code version: `claude --version`. Must be 1.0.17+ (ideally latest).
- Run the `mcp add` command in a separate terminal, not inside a Claude Code session.
- Try the single-line version of the command rather than multi-line.

### MCP connection drops

**Symptom:** MCP tools stop working mid-session, or "MCP needs reauthentication" on startup

**Explanation:** MCP configuration is persistent (you don't re-add it), but authentication tokens expire. TDL tokens expire every ~24 hours. Atlassian tokens last longer but still expire.

**Fix:** Run `/mcp` in Claude Code and re-authenticate the affected server.

### agent-browser not working

**Symptom:** `agent-browser open` fails or screenshots are empty

**Fix:** Ensure the browser skill is installed. Check that no other process is using the browser port. On Windows VMs, agent-browser may not work — this is a known limitation.

### Windows VM limitations

Known issues on Windows VMs:
- MCP servers (especially TDL) may fail to authenticate due to network/proxy constraints
- agent-browser may not function
- Workaround: Use Mac for Claude Code, copy results to VM if needed for compilation
