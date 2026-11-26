# clinix-core-web

React + Tailwind CSS frontend for ClinixCore, scaffolded with Vite/TypeScript/pnpm.

## Commands

- `pnpm dev` — start the Vite dev server.
- `pnpm build` — type-check (`tsc -b`) then build for production.
- `pnpm lint` — ESLint.
- `pnpm test` — run the test suite once (Vitest).
- `pnpm test:watch` — Vitest in watch mode.

## Mock data phase

`clinix-core-server` and `clinix-core-web` are being built in parallel for now: every feature's
`services/` folder exposes an interface backed today by a mock implementation with realistic
fixture data, mirroring the backend's real documented contract. See
[docs/conventions/frontend/architecture-principles.md](../docs/conventions/frontend/architecture-principles.md).

### Auth mock accounts

`src/features/auth/services/mockAuthService.ts` simulates `POST /api/v1/auth/login` against a
fixed set of fake accounts, one per institution role, plus one deactivated account:

| Role | Email | Password |
| --- | --- | --- |
| sys_admin | `sysadmin@clinixcore.test` | `SysAdmin123!` |
| admin | `admin@clinixcore.test` | `Admin123!` |
| medic | `medic@clinixcore.test` | `Medic123!` |
| special | `special@clinixcore.test` | `Special123!` |
| reception | `reception@clinixcore.test` | `Reception123!` |
| display | `display@clinixcore.test` | `Display123!` |
| medic (deactivated) | `inactive@clinixcore.test` | `Inactive123!` |
