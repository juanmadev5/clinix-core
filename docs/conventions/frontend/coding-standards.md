# Coding Standards — Frontend (React)

Stack-specific additions to [engineering-principles](../engineering-principles.md) — read that first; this note only adds what's specific to this stack.

## Scaffolding (already done)

`clinix-core-web` is already scaffolded via Vite + TypeScript (`pnpm create vite@latest`). **Package manager: pnpm, never `npm`/`yarn`** — see root `CLAUDE.md`.

## Naming

- File names: `PascalCase.tsx` for components, `camelCase.ts` for hooks/utils/services (`useThing.ts`, `patientsService.ts`).
- Props typed via an explicit `interface`/`type`, no implicit `any`, no `React.FC` (its implicit `children` typing is imprecise) — type props directly on the function signature.
- The callback/lambda-parameter naming rule (per [engineering-principles](../engineering-principles.md)) applies to `.map`/`.filter`/`.reduce`-style chains the same as everywhere else.
- Closed sets of options (role names, appointment/queue status, etc.) use a TypeScript `enum` or a union of string literals — matching the backend's own enum **names**, never a numeric value, exactly mirroring `clinix-core-server`'s "enums by name, never ordinal" rule, since these values cross the wire as strings either way.

## Styling — Tailwind

- Utility classes in markup by default; extract a component once the same utility combination repeats, never by writing custom CSS classes to "clean up" markup.
- **No arbitrary-value utilities** (`w-[323px]`, `text-[#1a2b3c]`) — add the value to `theme.extend` first, then use the token.
- **Semantic color tokens only** (`primary`, `danger`, `success`, `text-muted`, ...), never Tailwind's raw palette (`blue-500`) or a hardcoded hex, defined once as CSS custom properties and wired into `theme.extend.colors`. Naming by role, not by hue.
- Mobile-first breakpoints (unprefixed = smallest viewport, `sm:`/`md:`/`lg:`/`xl:` add overrides upward, never the reverse). Minimum verification set: ~375px, ~768px, ~1280px+ — see [responsive-design](../responsive-design.md).

## State management

- **Zustand** for global state, one store per feature/domain concern — avoid Redux-level ceremony unless a specific feature's state is genuinely Redux-shaped (documented exception, not the default).
- Local component state (`useState`/`useReducer`) for anything that doesn't need to be shared across features.

## Routing

- **React Router**, auth/permission guards centralized in one loader/wrapper at the route level — never duplicated inline per component. Route guards check the authenticated user's role against the same role model `clinix-core-server` already enforces (`SysAdmin`/`Admin`/`Medic`/`Special`/`Reception`/`Display`) — a route a role can't reach server-side shouldn't be reachable client-side either, even though the server remains the real enforcement point.
- Route paths, slugs, and parameter names are **English** regardless of UI language — `/patients/:patientId`, never `/pacientes/:idPaciente` — per [engineering-principles](../engineering-principles.md)'s `## Language`.

## Forms

- **React Hook Form** + **Zod** (via `@hookform/resolvers/zod`) for schema-based validation. A form's Zod schema should mirror the backend's own FluentValidation rules for that request (same required fields, same length bounds) documented in the relevant `clinix-core-server/README.md` section, so client-side validation never contradicts what the server will actually accept.

## Internationalization (i18n)

Project-owner-confirmed: **multi-language from the start**, via **react-i18next**. No literal UI strings in JSX, ever, even for the first single-language release — every user-facing string goes through a translation key from the first component that uses it. Translation keys live in per-locale JSON files under a shared `locales/` folder, lazy-loaded per feature once the project is large enough for that to matter.

## Authentication token storage — a stated, accepted deviation

`clinix-core-server` issues its self-issued JWT in the login response body (not as an `httpOnly` cookie) — see its own `README.md`. The React-stack convention's security checklist flags `localStorage`/`sessionStorage` token storage as a pattern to avoid in favor of an `httpOnly`-cookie-backed flow; changing the backend to set a cookie instead would be a real backend rework, not a frontend-only decision. Until/unless that's revisited: keep the token in memory (a Zustand auth store), not `localStorage`/`sessionStorage`, and accept that a hard page reload requires a fresh login rather than a silently-persisted session — this narrows (does not eliminate) the XSS-token-theft exposure the cookie-based flow would avoid entirely. Flagged here explicitly so it isn't silently "fixed" with `localStorage` later; revisit together with the backend if this ever needs to survive a reload without re-authenticating.

## Static analysis (mandatory before any task is done)

- `tsc --noEmit` — type-checking.
- `eslint .` (with `eslint-plugin-react-hooks`) — must pass clean.
