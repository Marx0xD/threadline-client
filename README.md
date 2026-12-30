# Threadline client

The Threadline frontend is a Next.js 16 App Router application for authentication, project ownership, and runtime investigation workflows. The current implementation covers the shared foundation, Keycloak authentication, registration and activation states, the contextual projects workspace, project-scoped flow browsing, and core reconstructed-flow investigation.

## Prerequisites

- Node.js 22+
- pnpm 10+
- The Threadline FastAPI backend
- A Keycloak realm with the public browser client `threadline-web`

The Keycloak client must allow the frontend origin and callback URLs used locally, including `http://localhost:3000/*`.

## Local setup

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Copy the environment template and adjust it for your services:

   ```bash
   cp .env.example .env.local
   ```

3. Start the frontend:

   ```bash
   pnpm dev
   ```

4. Open [http://localhost:3000](http://localhost:3000). Protected routes redirect to `/login`; the login action hands off to Keycloak with Authorization Code Flow and PKCE.

Browser API requests use the same-origin `/api/v1` path. Next.js rewrites that path to `THREADLINE_API_PROXY_TARGET`, which keeps the frontend compatible with the current FastAPI app without requiring browser CORS access.

Access and refresh tokens stay in the in-memory `keycloak-js` instance. Do not add a Keycloak client secret or token values to any `NEXT_PUBLIC_*` variable.

## Verification

```bash
pnpm test
pnpm lint
pnpm exec tsc --noEmit
pnpm build
```

## API types

The committed API schema types were generated from the backend OpenAPI document:

```bash
pnpm exec openapi-typescript http://localhost:8000/openapi.json -o lib/api/types/schema.ts
```

The generated file is not edited by hand. Feature API modules use these contracts and all HTTP requests pass through `lib/api/client.ts`.

## Navigation

- `/login` — Keycloak sign-in handoff
- `/register` — Threadline registration API
- `/activation-pending` — activation instructions
- `/projects?selected={publicProjectId}` — owned projects, reconstructed flows, and project setup
- `/projects/{projectId}/flows/{flowId}` — reconstructed request summary, operation hierarchy, and contextual operation inspection

See [docs/frontend-implementation.md](docs/frontend-implementation.md) for the architecture and Stitch-screen mapping.


## Threadline repositories

- [Backend](https://github.com/Marx0xD/threadline-backend)
- [Python SDK](https://github.com/Marx0xD/threadline-python-sdk)
- [Client](https://github.com/Marx0xD/threadline-client)
- [Source CLI](https://github.com/Marx0xD/threadline-source)
- [Demo application](https://github.com/Marx0xD/threadline-demo-test-app)
