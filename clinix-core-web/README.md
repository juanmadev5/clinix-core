# clinix-core-web

React + Tailwind CSS frontend for ClinixCore, scaffolded with Vite/TypeScript/pnpm.

## Commands

- `pnpm dev` — start the Vite dev server.
- `pnpm build` — type-check (`tsc -b`) then build for production.
- `pnpm lint` — ESLint.
- `pnpm test` — run the test suite once (Vitest).
- `pnpm test:watch` — Vitest in watch mode.
- `pnpm generate:types` — regenerate `src/shared/api/generated-types.ts` from the backend's OpenAPI document.

## Configuration

Copy `.env.example` to `.env` and adjust if needed.

- `VITE_API_BASE_URL` — the base URL every API request is issued against, defaulting to
  `clinix-core-server`'s local dev port (`http://localhost:5002`) when unset.
- `VITE_GRAFANA_URL` — optional base URL of Grafana (the `observability/` stack serves it on
  `http://localhost:3000`). When set, the audit-trail screen links to Grafana's dashboards and
  Explore; when unset, those links are hidden.

## Real backend integration

`clinix-core-web` integrates directly against the real, running `clinix-core-server`: every
feature's `services/` folder exposes an interface with a real implementation calling the shared
API client (`src/shared/api/httpClient.ts`), never a mock standing in for an endpoint that
already exists. See
[docs/conventions/frontend/architecture-principles.md](../docs/conventions/frontend/architecture-principles.md).

### Regenerating `generated-types.ts`

`src/shared/api/generated-types.ts` is generated from `clinix-core-server`'s OpenAPI document via
[openapi-typescript](https://github.com/openapi-ts/openapi-typescript) and committed, so a build
never depends on a live backend being reachable. To regenerate it after a backend change:

1. Start `clinix-core-server` in the `Development` environment (an `env-runner` task, not
   something this package does on its own).
2. Fetch its OpenAPI document and save it over `openapi/v1.json`, e.g.:
   ```sh
   curl http://localhost:5002/openapi/v1.json -o openapi/v1.json
   ```
3. Run `pnpm generate:types`.
4. Commit both `openapi/v1.json` and `src/shared/api/generated-types.ts`.

The OpenAPI document and HTTP JSON bodies both use snake_case. Each feature maps its generated wire types to camelCase view models before rendering.
