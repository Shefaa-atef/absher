# Editions: Demo vs Publish

The only difference between the two is the **AI agent** that answers questions about the project.
Both editions use Supabase.

## Switching

| Side | Flag | Demo | Publish |
|---|---|---|---|
| Backend | `FEATURE_AI_AGENT` in `backend/.env` | `true` | `false` |
| Frontend | `VITE_FEATURE_AI_AGENT` in `frontend/.env.demo` / `.env.publish` | `true` | `false` |

Frontend builds:

```powershell
npm run build:demo
```

```powershell
npm run build:publish
```

With the flag off:

- the backend never imports the agent module or the Claude SDK, and `/api/agent/*` returns 404
- the frontend never renders the chat widget, and `build:publish` leaves the agent code out of the bundle entirely

## Removing the agent for good

When you're ready to delete it instead of just switching it off:

1. Delete `backend/src/modules/agent/`
2. Delete `frontend/src/features/agent/`
3. In `backend/src/routes/index.js`, remove the block marked `DEMO ONLY`
4. In `frontend/src/components/layout/AppLayout.jsx`, remove the lines marked `DEMO ONLY`
5. Remove `agent` from both config files and the `*_AI_AGENT` / `ANTHROPIC_*` / `AGENT_*` lines from the env files
6. Uninstall the SDK:

```powershell
npm uninstall @anthropic-ai/sdk -w backend
```

To find anything left over, search the code for `DEMO ONLY`.
