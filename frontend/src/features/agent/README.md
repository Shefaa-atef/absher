# AI agent chat (DEMO ONLY)

The floating "Ask about the project" chat. **Not part of the publish edition.**

- Shown only when `VITE_FEATURE_AI_AGENT=true` (set in `.env.demo`, off in `.env.publish`)
- Loaded lazily from `components/layout/AppLayout.jsx`
- Talks to `POST /api/agent/chat` on the backend (see `backend/src/modules/agent/`)

Everything the agent needs on the frontend (component, hook, API call, styles) is in this folder,
so removing it means deleting this folder and the `DEMO ONLY` lines in `AppLayout.jsx`.
See [docs/EDITIONS.md](../../../../docs/EDITIONS.md).
