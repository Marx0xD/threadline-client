# Threadline frontend implementation

## Folder structure

The App Router owns routes and layouts. Shared primitives stay in `components/ui`, application chrome in `components/layout`, and each backend area keeps its API functions, hooks, and presentation together under `features`. Cross-feature infrastructure lives in `lib/api`, `lib/auth`, and `providers`.

```text
app/
├── (auth)/login, register, activation-pending
├── (dashboard)/layout.tsx
├── (dashboard)/projects/page.tsx
├── layout.tsx
└── page.tsx
components/
├── layout/
└── ui/
features/
├── ai-analysis/
├── auth/
├── diagnostics/
├── evidence/
├── flows/
├── projects/
└── source/
lib/
├── api/
│   ├── client.ts
│   └── types/schema.ts
└── auth/
providers/
```

## Routes and contextual navigation

- `/` redirects into the protected application entry point.
- `/login` starts Keycloak Authorization Code Flow with PKCE through a calm Threadline handoff screen.
- `/register` submits the public Threadline registration contract.
- `/activation-pending` explains the email activation requirement and offers a return to login.
- `/projects?selected={publicProjectId}` is the project workspace. Selecting a project updates the contextual pane and URL without replacing the shell. Its Overview tab browses reconstructed flows; Setup & access retains project identity and ingestion-key management.
- `/projects/{projectId}/flows/{flowId}` is the bookmarkable investigation route. It loads the persisted reconstructed case, presents the request summary and operation hierarchy, and progressively exposes deterministic findings, runtime evidence, database telemetry, and linked source metadata in the same workspace.

## API integration

`lib/api/client.ts` is the only HTTP transport. It owns the base URL, JSON handling, bearer headers, token refresh coordination, standardized errors, and unauthorized handling. Browser requests use the same-origin `/api/v1` base and a Next.js rewrite proxies them to the FastAPI origin because the current backend does not configure browser CORS. Feature API modules expose typed operations and feature hooks wrap those operations with TanStack Query. Types are generated from the backend OpenAPI schema with `openapi-typescript`.

The backend public `project_id` is used in browser URLs, project selections, reconstruction, diagnostics, runtime evidence, and source routes. The internal project UUID `id` is not inferred from the URL or substituted into those requests. The sole current exception is the AI analysis endpoint, which explicitly requires the internal UUID; that value is taken from the validated persisted diagnostic report returned by the backend.

## Authentication

`keycloak-js` is initialized once in a top-level provider with `check-sso` and PKCE S256. Tokens remain in the Keycloak instance's memory, are refreshed before authenticated requests and on expiry, and are never written to browser storage. `/auth/me` resolves the local Threadline identity only after Keycloak reports an authenticated session. Protected layouts render a neutral loading state until initialization completes, then redirect unauthenticated users to `/login` with a safe return path.

Registration is intentionally separate from login: the frontend sends only the four fields accepted by `/auth/register` and then shows the activation-pending experience. Logout first asks the backend to end the refresh-token session and then clears the Keycloak/browser session.

## Stitch screen mapping

| Stitch screen | Frontend feature |
| --- | --- |
| Authentication & onboarding | Login handoff, registration, activation pending, first-project creation, and one-time ingestion secret experience |
| Projects workspace | Contextual project list plus selected-project inspector at `/projects?selected=` |
| Project overview | Project-scoped reconstructed flow list, current-page search/filter/sort, failure emphasis, and offset pagination without unsupported analytics |
| Flow investigation | Dedicated flow URL with request summary, reconstructed operation hierarchy, contextual raw-node inspector, deterministic findings, runtime evidence, database telemetry, source metadata, and persistent project navigation |
| AI diagnostic analysis | Deliberately triggered, report-scoped structured analysis inside Flow Investigation with links back to deterministic findings and evidence |

## Verified contract limitations

The current project detail endpoint returns `ProjectResponse` only, despite an unused `ProjectDetailResponse` schema existing in backend code. It does not expose ingestion-key metadata after creation. The frontend can therefore show the raw secret only after project creation or rotation and cannot truthfully display an existing key's prefix after a reload. It offers rotation as the supported recovery path.

The Phase 4 flow browser uses `GET /flow-reconstruction/cases/projects/{project_id}`. The route accepts the owned public project ID, resolves it to the internal UUID at the backend boundary, returns reconstructed cases newest-first by case creation time, and supports `limit`/`offset`. It returns no total count and provides no server-side search, state filter, or alternate ordering, so those controls explicitly operate only on the currently loaded page. The response also includes complete `case_file` payloads even though the browser needs only summary fields; pages are capped at 25 to bound that over-fetching until the backend exposes a lightweight reconstructed-flow summary. Raw runtime evidence that has not yet produced a reconstructed case is not included in this list.

The investigation route uses `GET /flow-reconstruction/cases/projects/{project_id}/flows/{flow_id}`. The URL and request use the public project ID plus the execution `flow_id`; the response `id` is the separate reconstructed-case UUID. The persisted `case_file.operations` value is a nested hierarchy. Each node currently provides operation and parent IDs, event IDs and event kinds, event count, start/completion timestamps, status, error state/count, and children. The inspector preserves the complete raw node object. The reconstruction does not currently provide operation names, semantic operation types, operation durations, correlation IDs, source locations, SQL, payloads, or local variables.

Phase 5B reads the latest persisted deterministic report from `GET /flow-diagnostics/projects/{project_id}/flows/{flow_id}/latest` only when the Findings tab is opened. A missing report is distinct from a report with `no_issues_detected`; `POST /flow-diagnostics/projects/{project_id}/flows/{flow_id}` is invoked only by the user's Run/Refresh action. Diagnostic runtime-event and database-insight references use SDK `event_id` values, operation references use `operation_id`, and reconstructed-case references use the separate case UUID. The updated `PersistedFlowDiagnosticReport` contract exposes `report_id`; the Findings view can lazily list up to 100 persisted flow reports and permits selection only when case ID, flow ID, reconstruction version, and evidence hash match the current reconstruction.

Runtime evidence uses `GET /runtime-evidence/projects/{project_id}/flows/{flow_id}/events`. The endpoint returns the complete event list without pagination; the UI makes one cached flow-scoped request shared by the Runtime Evidence and Database tabs. Database summaries come from the reconstructed `case_file.db`, while event-level counts and fingerprint IDs come from actual runtime event fields and `indexed_fields.db.top_query_fingerprint_ids`. Obvious credential-bearing keys are redacted in structured payload views.

Source context uses `GET /source-linking/projects/{project_id}/flows/{flow_id}` and, only after an explicit user action, `GET /source-intelligence/projects/{project_id}/snapshots/{snapshot_hash}` for indexed file symbols. Source links carry the reconstructed-case UUID, snapshot/version identity, file, route, symbol, line metadata, and a resolution status such as `matched`, `ambiguous`, or `waiting_snapshot`. Exact source content is not exposed through an owner-authenticated browser API: the only current transport is `/source-retrieval/ws`, authenticated with an ingestion key and intended for the SDK-side source client. The frontend therefore states that code is unavailable rather than connecting the browser to that channel.

Phase 6 uses `POST /ai/projects/{internal_project_uuid}/flows/{flow_id}/reports/{report_id}/analyze`. The internal project UUID and persisted report UUID come from the same selected `PersistedFlowDiagnosticReport`; the public project identifier is never substituted. The frontend validates the report against the current reconstructed case ID, execution flow ID, reconstruction version, and evidence hash before exposing analysis. The request is a TanStack Query mutation invoked only by Analyze with AI or an explicit retry—opening the flow or AI tab never starts analysis. Results remain scoped to the selected report in local workspace state and are not persisted as frontend history.

AI output follows `AIDebugAnalysis`: summary, key findings, hypotheses and reasoning, AI-estimated confidence, uncertainties and missing evidence, and next investigations. A reference is navigable only when its exact string matches a diagnostic item ID or evidence record ID in the selected report. Unresolved model references remain visible and are not guessed. The backend currently returns no analysis ID, timestamps, provider/model metadata, or persisted analysis history.
