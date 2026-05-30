# Development Notes

## Architecture

The backend is split by feature under `backend/app/features`. Shared infrastructure lives under `backend/app/db`, `backend/app/storage`, `backend/app/jobs`, and `backend/app/ai`.

The frontend is split by feature under `frontend/src/features`. Shared API, hooks, and UI primitives live under `frontend/src/shared`.

## Agent Boundaries

- Left rail Chats tab: `frontend/src/features/leftRail/chatsTab`
- Left rail Excels tab: `frontend/src/features/leftRail/excelsTab`
- Chat workspace: `frontend/src/features/chat`
- Report drawer: `frontend/src/features/reportDrawer`
- Ingest UI: `frontend/src/features/ingest`
- Settings UI: `frontend/src/features/settings`
- Files backend: `backend/app/features/files`
- Ingest backend: `backend/app/features/ingest`
- Reporting backend: `backend/app/features/reporting`
- Prompt system: `backend/app/ai/prompts`

Agents should modify shared folders only when changing a shared contract.

## Non-Cheating Gates

- Runtime model calls go through `ModelGateway`; tests may inject deterministic clients.
- Prompt modules include metadata for future variants/evals.
- Report and visual artifacts carry version/status/source metadata.
- Frontend features use typed API modules; raw `fetch` belongs only in `frontend/src/shared/api/client.ts`.
