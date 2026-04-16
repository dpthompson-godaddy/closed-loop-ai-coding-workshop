# Workshop Docs

| File | Description |
|------|-------------|
| [SETUP.md](SETUP.md) | Pre-workshop setup instructions |
| [claude-code-101.md](claude-code-101.md) | Claude Code 101 slides (~15 min fundamentals) |
| [claude-code-101.html](claude-code-101.html) | Pre-built HTML slides |
| [workshop-slides.md](workshop-slides.md) | Main workshop slides (closed-loop agentic coding) |
| [workshop-slides.html](workshop-slides.html) | Pre-built HTML slides |

## Presenting slides

Open any `.html` file in a browser, or use Marp's live preview:

```bash
marp docs/claude-code-101.md --preview
marp docs/workshop-slides.md --preview
```

## Regenerating slides

```bash
npm install -g @marp-team/marp-cli

# Claude Code 101
marp docs/claude-code-101.md --html --output docs/claude-code-101.html

# Workshop slides
marp docs/workshop-slides.md --html --output docs/workshop-slides.html
```
