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

## Visual design system (light/dark, project-owner-confirmed)

A distinctive clinical palette — never a generic SaaS teal/blue, never a cliché warm cream-and-terracotta scheme — with a single typeface and full light/dark support. This is the baseline every screen builds on; don't introduce a one-off color or font outside of it.

### Typography

**Plus Jakarta Sans** (self-hosted via `@fontsource/plus-jakarta-sans`, SIL Open Font License — never the Google Fonts CDN, for privacy/performance) is the only typeface. Weights 400/500/600/700 (Regular/Medium/SemiBold/Bold) cover every hierarchy need; don't add Light/Black or a second family. Registered once as the `--font-sans` theme variable in `src/index.css` and imported in `src/main.tsx`; components never reference the font name directly, only the `font-sans` utility (applied once on `body`, inherited everywhere).

### Color tokens

Defined as paired CSS custom properties in `src/index.css` — a light value under `:root`, a dark override under `.dark` — then wired into Tailwind's `@theme` as the only color tokens the app uses. Every pair is verified against WCAG AA (4.5:1 for normal text, 3:1 for large text/UI-component boundaries like input borders) with a real contrast calculation, not eyeballed; re-verify any token you ever change the same way.

| Token | Light | Dark | Role |
| --- | --- | --- | --- |
| `background` | `#EDF1EF` | `#121820` | page background |
| `surface` | `#FFFFFF` | `#1B2430` | cards/inputs/panels |
| `text` | `#14213D` | `#EDEFF2` | primary text |
| `text-muted` | `#4B5768` | `#9AA5B1` | secondary text |
| `border` | `#818583` | `#5C748F` | flat borders (inputs, tables, cards) |
| `primary` | `#2F6F62` | `#4F9C87` | primary actions |
| `warning` | `#A35B1A` | `#D98A3D` | attention/alert (step-up, warnings) |
| `success` | `#3F8C5F` → `#377A53` (see note) | `#5BAE7D` | success status/actions |
| `danger` | `#B3261E` | `#E5534B` → `#EE564E` (see note) | danger status/actions |
| `on-accent` | `#FFFFFF` | `#121820` | text/icon placed on top of a solid `primary`/`success`/`danger`/`warning` fill |

**`on-accent` exists because "white text on a colored button" isn't always AA-compliant** — in dark mode, `primary`/`success`/`warning`/`danger` are bright/saturated enough against the dark surface that *dark* text clears 4.5:1 on top of them, not white. Any filled-accent button uses `text-on-accent`, never a hardcoded `text-white`/`text-surface`.

**Adjustments made from the first proposed values, and why** (re-run the same check before changing any of these again):
- Light `border` darkened from `#D7DEDA` (1.37:1 against `surface`) to `#818583` to clear the 3:1 non-text-contrast minimum against both `background` and `surface`.
- Dark `border` lightened from `#2C3744` (1.29:1 against `surface`) to `#5C748F` for the same reason.
- Light `success` darkened from `#3F8C5F` (4.10:1 as text, and as a button fill under white text) to `#377A53` to clear 4.5:1 in both roles.
- Light `warning` darkened from `#B5651D` (4.34:1 as text on `surface`) to `#A35B1A`.
- Dark `danger` lightened from `#E5534B` (4.23:1 as text on `surface`) to `#EE564E`.

No `secondary`/`accent` tokens — a hover state on a filled `primary` button uses Tailwind's opacity modifier (`hover:bg-primary/90`) instead of a second hand-picked color, since that's one fewer token to keep AA-verified for no real benefit.

### Dark mode mechanics

Tailwind CSS v4's documented manual-toggle pattern: `@custom-variant dark (&:where(.dark, .dark *));` in `src/index.css`, combined with a `.dark` class toggled on `<html>`. Because every color token above is a CSS custom property that's simply redefined under `.dark`, no component ever needs a `dark:`-prefixed utility for color — toggling the class is enough. The toggle itself (`src/shared/theme/`) is a small Zustand store + hook: persists the user's explicit choice to `localStorage`, and keeps following `prefers-color-scheme` live until the user actually uses the toggle once. A tiny inline script in `index.html` applies the right class before the app's module script runs, to avoid a flash of the wrong theme on load.

### Layout principles

- **No "SaaS card kit"**: don't wrap everything in identical white rounded cards with the same drop shadow. Use flat `border-border` for structural grouping (tables, cards, panels); reserve elevation/shadow for things that actually float above the page (dropdowns, modals).
- **A panel that requires step-up re-authentication or otherwise represents a sensitive action is structurally distinct**, not a card identical to every other panel — e.g. a `border-l-4 border-warning` left accent, not just different body text.
- **Status is a color dot + text label, never a generic pill/badge** (see `AccountStatusIndicator` for the pattern — a small `rounded-full` dot in the status's semantic color, next to the label in that same color).
- Keyboard focus must stay visible on every interactive element (native focus rings/`focus:outline-2 focus:outline-primary` are enough — don't suppress them).
- Any transition/animation respects `prefers-reduced-motion` — handled globally once in `index.css`, not per utility class.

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

## Authentication token storage — resolved via backend-issued refresh tokens

`clinix-core-server` issues its short-lived (15 min) self-issued JWT in the login response body, and additionally sets an `httpOnly`+`Secure`+`SameSite=Strict` refresh-token cookie (scoped to its own `/api/v1/auth` path, 7-day lifetime, one-shot rotation) — see its own `README.md`. The access token is still kept in memory only (a Zustand auth store), never `localStorage`/`sessionStorage` — that part of the original deviation stands, since the access token itself is still exposed to XSS if it were persisted there. What's changed: a hard page reload no longer forces a fresh login. `src/App.tsx` mounts `features/auth/hooks/useSessionLifecycle.ts` once, which silently restores the session from the refresh-token cookie on mount, reschedules a proactive refresh before each access token's own expiry, and registers a reactive 401-retry handler on the shared API client (`src/shared/api/httpClient.ts`'s `setUnauthorizedHandler`) — all funneled through one single-flight `refreshSessionOnce` (`src/features/auth/services/sessionRefresh.ts`) so a proactive and a reactive refresh never race the backend's one-shot rotation. The refresh token itself never passes through JS at any point (the browser attaches/receives the cookie automatically via `credentials: 'include'`), so this closes the original note's gap without ever putting a token in persistent, XSS-exposed client storage.

## Static analysis (mandatory before any task is done)

- **`tsc -b` (matching `pnpm build`'s own project-reference build), not `tsc --noEmit`.** This project's multiple `tsconfig.*.json` files are wired via TypeScript project references; `tsc --noEmit` type-checks each file in isolation and can report clean while `tsc -b` still fails on a cross-reference narrowing/signature mismatch `--noEmit` never sees. A real type error (a nullable `accessToken` passed into a service call) shipped past two review passes specifically because `tsc --noEmit` was run instead of `tsc -b` — always run `tsc -b`, the same command the real build uses, never substitute `--noEmit` as a shortcut.
- `eslint .` (with `eslint-plugin-react-hooks`) — must pass clean.
