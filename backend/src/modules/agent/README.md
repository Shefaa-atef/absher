# AI agent (DEMO ONLY)

Answers visitors' questions about the project. **Not part of the publish edition.**

- On/off switch: `FEATURE_AI_AGENT` in `backend/.env`. When it's off, this folder is never imported.
- Endpoint: `POST /api/agent/chat` with `{ messages: [{ role, content }] }`, returns `{ reply }`
- Model: `AGENT_MODEL` (default `claude-opus-5-5`) at `AGENT_EFFORT` (default `low`)
- Needs `ANTHROPIC_API_KEY` in `backend/.env`

## What it knows

Everything in [`knowledge/`](knowledge/): every `.md` file, in file-name order. Edit those files to
change its answers. Use `{{APP_NAME}}` instead of the product name.

## Removing it

See [docs/EDITIONS.md](../../../../docs/EDITIONS.md).
