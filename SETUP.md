# Workshop Setup

Complete these before the session — we won't have time to troubleshoot setup during the workshop.

## 1. Install Claude Code

Follow the gocode setup guide: https://tdl.gdcorp.tools/docs/products/ai/agentic-coding/claude/how-to-set-up-claude-code

## 2. GitHub CLI auth

```bash
gh auth status
```

If not set up, run `gh auth login`.

## 3. Clone and run the workshop repo

```bash
git clone https://github.com/gdcorp-engineering/closed-loop-ai-coding-workshop
cd closed-loop-ai-coding-workshop
npm install
npm run dev
```

Open http://localhost:3000 — you should see a health check page showing your GitHub username.

## 4. Install agent-browser

Browser automation CLI we'll use for visual verification.

```bash
npm install -g agent-browser
agent-browser install
```

Confirm it works:

```bash
agent-browser open https://example.com && agent-browser screenshot && agent-browser close
```

## 5. Connect MCP servers

These give Claude Code access to GoDaddy internal tools.

### Atlassian (Jira + Confluence)

Add the server:

```bash
claude mcp add --transport http atlassian https://mcp.atlassian.com/v1/mcp
```

Then authenticate:
1. Open Claude Code
2. Type `/mcp`
3. Hit enter on "atlassian" to open browser auth
4. Follow the instructions and add to `godaddy-corp.atlassian.net`

Test it — paste this into Claude Code:

> Use the atlassian MCP to show Jira tickets assigned to me

### TDL (Technical Documentation Library)

Follow setup instructions at https://tdl.gdcorp.tools/docs/meta/ai/ht-use-mcp-server

Test it — paste this into Claude Code:

> Use the tdl MCP to tell me about the tech radar status of nosql dbs at godaddy

## 6. Pick 2-3 GitHub repos

Have `owner/repo` names ready for repos your team works in. You'll use these during the exercise.

## Verify everything works

Quick checklist:
- [ ] `claude --version` returns a version
- [ ] `gh auth status` shows you're logged in
- [ ] `npm run dev` in the workshop repo serves http://localhost:3000
- [ ] `agent-browser open https://example.com && agent-browser screenshot && agent-browser close` succeeds
- [ ] Atlassian MCP responds to a Jira query in Claude Code
- [ ] TDL MCP responds to a tech radar query in Claude Code
