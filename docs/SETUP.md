# Workshop Setup

Complete these before the session — we won't have time to troubleshoot setup during the workshop.

## 1. Install Claude Code

Follow the gocode setup guide: https://tdl.gdcorp.tools/docs/products/ai/agentic-coding/claude/how-to-set-up-claude-code

> **Note for Windows Users:**
>
> It is recommended to install Claude in WSL.
>
> WSL Setup guide: https://godaddy-corp.atlassian.net/wiki/spaces/DCENG/pages/4391076850/Initial+Setup

## 2. GitHub CLI auth

```bash
gh auth status
```

If not set up, run `gh auth login`.

## 3. Clone and run the workshop repo


### Cloning the repo
```bash
git clone https://github.com/gdcorp-engineering/closed-loop-ai-coding-workshop
```

If you're already using SSH for Git authentication, you can instead use the below command to clone the repo.
```bash
git clone git@github.com:gdcorp-engineering/closed-loop-ai-coding-workshop.git
```

### Setup NodeJS if needed

Setup guide for NodeJS for NPM commands: https://tdl.gdcorp.tools/docs/products/frameworks-languages/programming-languages/nodejs/ht-install-nodejs

### Navigate and setup
```bash
cd closed-loop-ai-coding-workshop/exercise
npm install
npm run dev
```

Open http://localhost:3000 — you should see the health check page.

## 4. Connect MCP servers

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

## Verify everything works

Quick checklist:
- [ ] `claude --version` returns a version
- [ ] `gh auth status` shows you're logged in
- [ ] `npm run dev` in `exercise/` serves http://localhost:3000
- [ ] Atlassian MCP responds to a Jira query in Claude Code
- [ ] TDL MCP responds to a tech radar query in Claude Code
