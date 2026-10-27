# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Threadline is for developers investigating failing or degraded application requests. They need to move from a concise failure summary into the runtime operations, events, diagnostics, evidence, source context, and AI-assisted hypotheses that explain what happened.

## Product Purpose

Threadline is a runtime debugging and diagnostics platform. It collects runtime evidence, reconstructs execution flows, applies deterministic diagnostics, connects findings to source intelligence and semantic retrieval, and can produce structured AI-assisted analysis. Success means a developer can understand a failure quickly without losing access to the underlying technical evidence.

## Positioning

Threadline joins reconstructed runtime execution, deterministic diagnostic findings, source context, and deliberately triggered AI analysis in one evidence-preserving investigation workflow.

## Operating Context

Users authenticate through Keycloak, work within projects they own, configure ingestion credentials, browse reconstructed flows, and open a dedicated investigation workspace for a flow. Project selection is contextual and bookmarkable rather than a jump to a disconnected dashboard.

## Capabilities and Constraints

- The FastAPI backend and its OpenAPI contract are authoritative.
- Authentication uses Keycloak OpenID Connect Authorization Code Flow with PKCE; the browser client is `threadline-web`.
- Access and refresh tokens must remain in memory and must not be stored in local storage.
- Server state uses TanStack Query; shareable selection state belongs in the URL; local interaction state remains local.
- Public project identifiers and internal project UUIDs must not be conflated.
- The UI must not fabricate telemetry, diagnostics, source data, AI confidence, infrastructure metrics, or unsupported actions.
- The current delivery scope includes Foundation, Authentication, Projects, project-scoped Flow Browsing, and core reconstructed-flow investigation. Deterministic diagnostics, separate evidence inspection, source context, semantic retrieval, and AI analysis remain future phases.

## Brand Commitments

- Product name: Threadline.
- The supplied “Calm Diagnostics” Stitch package is the visual source of truth.
- The interface is light-first, warm neutral, indigo-accented, professional, approachable, and restrained.
- Inter is used for interface typography and JetBrains Mono for technical information.
- Existing shadcn/ui components with the Maia preset, Tailwind CSS, and Lucide icons remain the component foundation; no second UI library is introduced.

## Evidence on Hand

- Five Stitch screen references and HTML prototypes are available under `/home/ixr/Downloads/archives/threadline-simple-ui/stitch_threadline_developer_debugging_platform`.
- The Calm Diagnostics design specification is available alongside those screens.
- The FastAPI backend repository is available as a sibling workspace for read-only contract inspection.
- Production project, flow, and diagnostic data must come from the backend; sample production claims must not be invented.

## Product Principles

- Simple by default; detailed on demand; nothing important lost.
- Preserve investigation context while navigating related information.
- Lead with what happened, what failed, and what to investigate next.
- Keep observed evidence, deterministic diagnostics, and AI-generated hypotheses visibly distinct.
- Prefer explicit empty, unavailable, forbidden, and failure states over blank surfaces.

## Accessibility & Inclusion

Use semantic controls, visible keyboard focus, readable type sizes, sufficient contrast, reduced-motion support, and responsive layouts that stack or collapse secondary information instead of shrinking technical content below legibility.
