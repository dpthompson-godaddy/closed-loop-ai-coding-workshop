# Workshop Docs

| File | Description |
|------|-------------|
| [SETUP.md](SETUP.md) | Pre-workshop setup instructions |
| [claude-code-101.md](claude-code-101.md) | Marp slide source (~15 min fundamentals presentation) |
| [claude-code-101.html](claude-code-101.html) | Pre-built HTML slides (open in browser) |

## Presenting the 101 slides

Open `claude-code-101.html` in a browser, or use Marp's live preview:

```bash
marp docs/claude-code-101.md --preview
```

## Regenerating slides

```bash
npm install -g @marp-team/marp-cli

# HTML
marp docs/claude-code-101.md --html --output docs/claude-code-101.html

# PDF
marp docs/claude-code-101.md --pdf --output docs/claude-code-101.pdf
```
