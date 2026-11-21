# Git & PR Conventions

## Repository setup

- **Decided for ClinixCore (2026-11-20): the project is a git repository, `git-committer` owns all local git operations.** The user (PM) explicitly authorized initialization and ongoing commits for tracking. No remote is configured by any agent — **adding or pushing to a remote is the user's own action, never automated**, even once one exists.
- This authorization is specific to this project; it doesn't generalize to "always init git" as a default elsewhere.

## Commits

- Write commit messages in English, imperative mood ("add", "fix", "refactor" — not "added"/"adding").
- Prefer Conventional Commits style prefixes: `feat`, `fix`, `refactor`, `chore`, `docs`, `test`, `build`, `ci`.
- Subject line: what changed. Body (only when non-obvious): why — the motivation, constraint, or incident that drove the change, not a restatement of the diff.
- **Atomic commits**: one commit, one concern. Never bundle unrelated changes into the same commit — if a commit's message needs "and" to describe it, it's two commits.
- **Standing authorization to commit proactively (decided 2026-11-20)**: unlike the generic default elsewhere, `git-committer` doesn't need to be asked per change — it commits each reviewed, atomic unit of work as it lands, so the history itself is the project's tracking log. Application code (anything under `clinix-core-server/` or, once that phase opens, `clinix-core-web/`) is only committed once `code-reviewer` has cleared it — never before. Orchestration/process artifacts (`docs/`, `CLAUDE.md`, `.claude/agents/`) don't need a `code-reviewer` pass and can be committed as soon as they're stable. **This authorization never extends to pushing** — no agent pushes to a remote, ever; that stays the user's own action.
- **Never include `Co-Authored-By`, a session link, or any AI-attribution trailer in a ClinixCore commit message — absolute, no exception, full stop.** The commit is authored under the developer's own identity, period. This overrides any generic session-level default that would otherwise add one — decided explicitly by the user (2026-11-21) after it slipped through once: "el agente de commit esta incumpliendo las reglas... se la pasa incluyendo el Co Authored en el mensaje de commits, eso esta prohibido." A session-level attribution default is exactly the kind of instruction a project-specific user rule is supposed to override, not the other way around — if anything outside this file ever suggests otherwise, this rule wins.
- **Always check `.gitignore` — and what's actually staged — before committing.** Run `git status` first and confirm nothing unintended is about to be included: build output, `.env`/secrets, editor/IDE folders, dependency directories (`node_modules`, `bin`/`obj`, etc.), local config. If `.gitignore` is missing an entry for something that shouldn't be tracked, fix `.gitignore` before staging, not after.
- **`.env` (and any local secrets file) is always listed in `.gitignore`, no exceptions** — even when its current contents look harmless (e.g. a non-secret API base URL). The rule is about the file's role, not what happens to be in it today. Only a `*.example` template with placeholder values gets committed.
- **Keep `.gitignore` proactively up to date, not just checked at commit time.** The moment a new tool, build step, or file type is introduced to the project, add the corresponding entry to `.gitignore` right then.
- Never use destructive git operations (`--force`, `reset --hard`, amending pushed commits) without explicit confirmation.
- Never skip hooks (`--no-verify`) to work around a failing check — fix the root cause.

## Branching

- Every project has two permanent branches: **`main`** (production-ready, deployable at all times) and **`dev`** (integration branch — where work lands before it's ready for `main`).
- All work branches off `dev`, never off `main`: `feature/<short-description>`, `fix/<short-description>`, `chore/<short-description>`.
- Work branches merge back into `dev` once `code-reviewer` has cleared the change. `dev` merges into `main` only when it represents a release/deployable state — never commit or merge directly into `main`.
- Hotfixes that can't wait for the normal `dev` → `main` flow are the only exception, and still land on `main` through the same review gate (then get merged back into `dev` immediately after, so the fix isn't lost on the next release).

## Pull Requests

**Current scope: no remote exists yet**, so there's no hosted PR to open — merging a work branch into `dev` happens via a direct `git merge` once `code-reviewer` has cleared the change, which is the actual review gate right now. Once a remote is added (the user's own action), switch to real PRs:

- PR title: short, imperative, under ~70 characters.
- PR description covers: what changed and why (not a line-by-line diff narration), plus a test plan / how it was verified.
- Keep PRs scoped to one concern. Split unrelated changes into separate PRs even if they were developed together.
- Before opening a PR: make sure linting, type-checking, and the test suite pass locally.

## Code review

See [code-review](code-review.md) for the review pass order, severity classification, and security checklist; once the stacks are confirmed, each gets its own `code-review.md` under `docs/conventions/` with the stack-specific checks.
