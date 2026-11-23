# Engineering Principles

Rules that apply to every part of ClinixCore, regardless of stack. Once the frontend/backend stacks are confirmed, each stack's own `coding-standards.md` (to be added under `docs/conventions/`) adds only what's specific to that stack (code examples, doc-comment format, tooling) and never contradicts this note.

## Language

- All code, identifiers, comments, commit messages, and documentation are written in **English**.
- The only exception is text that is user-facing in the UI (labels, messages, validation text), which follows the project's target language(s).
- **URLs are not user-facing text.** Route paths, URL slugs, path/query parameter names, route names, and navigation constants are always English, even when the UI is entirely in another language — `/patients/:id/edit?page=2`, never `/pacientes/:id/editar?pagina=2`. The only exception is a localized-URL requirement explicitly requested (e.g. per-locale SEO slugs on a public multi-language site); never assume it.
- If the backend returns semantic codes/keys instead of literal text (e.g. `ERROR_INVALID_CREDENTIALS`) and the client maps them to localized strings, the codes themselves are still English constants — only the mapped UI text is localized.

## Naming

- Every identifier must be understandable **at first glance**, with no need to trace back through the code to figure out what it represents. This includes variables, parameters, and — just as strictly — **callback/lambda parameters** in collection, stream, and reactive chains (`map`/`filter`/`reduce`/`fold`-style).
- Never name a callback parameter after a generic placeholder letter (`e`, `x`, `el`, `arr`) when a descriptive name is one keystroke away.
- The one broadly accepted exception is a raw numeric index in a tight loop (`i`). Everything else — including nested callback parameters shadowing an outer one — gets a real, descriptive name.
- Avoid generic, content-free names (`data`, `result`, `item`, `obj`, `temp`) for any variable or parameter whenever a name that describes what the value actually represents is available — `pendingAppointment`, not `appointment`, once there's more than one appointment-shaped value in scope. A generic name forces the reader to trace the code back to figure out what it holds; a descriptive one says it up front.

## No magic values

- Never inline literal strings or numbers that carry meaning (status codes, role names, config keys, thresholds, route paths, storage keys, etc.).
- Always extract them to named constants, or to an enum when the value represents a closed set of options (e.g. the role list: `sys_admin`, `admin`, `medic`, `special`, `reception`, `display`).
- When persisting or transmitting an enum (DB, JSON, local storage, query params), always use its **name** (or a stable string value), never its ordinal/index/numeric value. Ordinals silently break when a member is added, removed, or reordered; names are stable and self-documenting across boundaries.

## DRY

- Duplication is a defect, not a style preference. If the same logic (not just similar-looking code) appears more than once, extract it — a function, a shared component, a base class, a utility module, whatever fits.
- DRY applies to logic and business rules, not to superficial structural similarity. Do not force an abstraction over code that merely looks alike but represents different concerns — that creates false coupling.

## SOLID

Applied together with DRY, not instead of it.

- **Single Responsibility**: a class/module/component/function has one reason to change. If describing what something does requires "and", it's a candidate to split.
- **Open/Closed**: extend behavior by adding new code (a new implementation of an interface, a new case), not by modifying working code to special-case a new scenario — especially across module boundaries.
- **Liskov Substitution**: a subtype/implementation must be usable anywhere its base type/interface is expected, without the caller needing to know which concrete type it got. If a caller has to type-check or special-case a specific implementation, the abstraction is wrong.
- **Interface Segregation**: don't force a consumer to depend on methods it doesn't use. Prefer several small, focused interfaces/abstractions over one large one.
- **Dependency Inversion**: high-level/business logic depends on abstractions, not on concrete infrastructure.

Apply these pragmatically: they're a guide for keeping code changeable, not a checklist to satisfy for its own sake. This doesn't apply to injected dependencies — those always get an interface/abstraction, from the first implementation. It's about internal structure: don't split a class into multiple pieces or add extra indirection with no real boundary or reason to change — that's premature abstraction.

## KISS

- The simplest design that actually satisfies the requirement wins — not the simplest-looking one, the simplest one that's still correct and complete. Prefer a plain method over a pattern (Strategy, Factory, Visitor, a generic pipeline) when the plain version reads just as clearly and nothing concrete demands the extra machinery yet.
- This is the same instinct as SOLID's premature-abstraction warning and DRY's "don't force an abstraction over superficial similarity," applied one level up: before adding a layer of indirection, a configuration knob, or a generic solution to a specific problem, ask whether a reader six months from now (including a future agent) would find the simpler version easier to hold in their head. If yes, that's the one that ships.
- Simple is not the same as sparse: KISS never excuses skipping error handling at a boundary, skipping a test the Testing section already requires, or skipping the DRY extraction once real duplication exists. It's a tiebreaker for *how* to build the thing that's actually required, not a reason to build less of it.

## Prefer explicit `if`/`else` over the ternary operator

- Avoid the ternary conditional operator (`condition ? a : b`) where it makes the code harder to read at a glance — which in practice is most of the time it'd otherwise be reached for. An explicit `if`/`else` (or a guard clause, per the stack's Control flow section) states the same logic as separate statements a reader can step through, instead of a single dense expression.
- The one case where a ternary is still fine: a trivial, single-condition assignment where both branches are short literals or simple expressions with no side effects and no nesting (`var label = count == 0 ? "none" : "some";`). The moment a ternary nests another ternary, spans more than one line, or either branch does more than return a plain value, rewrite it as `if`/`else`.
- This is the same instinct as KISS above, applied to one specific syntax choice: the explicit form costs a few more lines; it never costs the reader a re-read to figure out which branch they're in.

## Architecture

- The default architecture and layout for each stack is decided once the stack-specific `architecture-principles.md` is added under `docs/conventions/` — it isn't a per-feature choice unless that note says so.
- **Never create a folder/package that ends up empty.** The folder tree shown in a stack's own note is the *shape* the project converges toward, not a scaffold to stamp out up front — create a folder only at the moment it actually gets its first file.
- Corollary: don't pre-create the full folder tree for a new feature "so it's ready" — add each folder as the corresponding file is written.

## Comments

- Default to no comments. Code should be self-explanatory through naming. This stays the default for trivial code — getters, direct mappings, anything a well-named signature already explains.
- Write a comment when it captures a **non-obvious why**: a hidden constraint, a workaround for a specific bug/API quirk, a business rule that isn't derivable from the code itself.
- **Exception to "never comment on what"**: add a short doc-comment above a function when it's genuinely complex or abstract enough that a competent reader can't infer its purpose/approach from the name + signature + a read of the body alone. This is not an invitation to comment everything — it's for the specific cases where the "what" itself isn't obvious:
  - Recursive logic or non-trivial algorithms (backtracking, graph traversal, DP).
  - Multi-step chains of higher-order functions or operators with several transformations stacked.
  - Generic/abstract code (complex generics, reflection, metaprogramming, Strategy/Visitor-style patterns where intent isn't clear without seeing how it's used).
  - Rule of thumb: if describing what the function does in one sentence would require walking through more than 2-3 chained steps, or the function's name doesn't communicate *how* it achieves its result, it qualifies.
  - Format: the stack's doc-comment syntax above the declaration — 1-3 lines, summarizing purpose and approach, not a line-by-line narration. Comments inside the function body are still off the table for this case.
- **Never point a comment at a project document** — no `// see docs/PROJECT.md §2`, `// per docs/conventions/...`, ticket/issue IDs, or any other pointer to a README, spec, ADR, or ticket. Docs and tickets get renamed, moved, or closed; the reference rots silently and the reader can't tell. If a decision needs more context than a short why-comment captures, that context belongs in the PR description or commit message, never a pointer baked into the source.

## Error handling

- Validate and handle errors at system boundaries (user input, external API responses, I/O). Don't add defensive checks for states that are impossible given internal invariants already enforced by the type system or framework.
- Fail loudly in development; degrade gracefully (with proper logging) in production paths that face end users.
- See [error-handling-principles](error-handling-principles.md) for the policy on what errors/logs must look like; the stack's own `error-handling.md` (to be added) covers the concrete mechanism.

## Definition of done

A task is never "done" just because it behaves correctly or compiles. Before considering any task/feature finished, every applicable item below must be checked:

- **Static analysis** — passes clean, with no new errors or warnings introduced by the change.
- **Tests** — pass locally; if the change touches logic covered by [Testing](#testing) below, new tests were written for it (see [testing-principles](testing-principles.md)).
- **Self-review** — the full diff was read start to finish before calling the task done, per [code-review](code-review.md)'s self-review section.
- **Docs** — the project's README was updated if the change affects it ([readme-conventions](readme-conventions.md)); `docs/SOURCES.md` was updated if a new official source was consulted ([sources-policy](sources-policy.md)).
- **Scope check** — the change matches exactly what was asked, with no unrelated edits left in (see [Scope discipline](#scope-discipline) below).
- **No residue** — no leftover debug code, commented-out blocks, or unowned TODOs.

## Testing

- Tests are **not a blanket requirement for every feature or every piece of logic.** Writing tests for a trivial CRUD wrapper or low-stakes glue code is its own form of over-engineering — see Scope discipline below.
- Tests **are mandatory** for business logic that's genuinely delicate and error-prone — in ClinixCore that includes: authorization/role-access checks (who can see which patient's data), appointment-slot calculation and scheduling logic, consultation-queue state transitions, and anything where a silent bug would expose patient data to the wrong role or corrupt a medical record rather than just cause a cosmetic glitch.
- The judgment call: "if this breaks silently, how bad is it?" — if the honest answer involves a user seeing another patient's data, a wrong prescription being recorded, or a queue landing in an invalid state, it needs tests.
- See [testing-principles](testing-principles.md) for the structure and mocking conventions used once tests are warranted.

## Scope discipline

- Implement what the task requires. Don't add speculative flexibility, extra config options, or abstractions for hypothetical future needs.
- No half-finished implementations: either a feature is complete for its intended scope, or it isn't started.

## Ask vs. assume

- **Ask, and don't proceed until answered**, when: the decision is business/domain-specific and not inferable from the existing code or `docs/PROJECT.md` (e.g. what should happen when a field is null in a specific clinical flow); multiple reasonable interpretations exist with materially different outcomes (breaking vs. additive change, the shape of a data model). Check `docs/PROJECT.md` and this project's `CLAUDE.md` first — don't ask what's already documented there.
- **Decide and proceed**, when: it's a routine implementation detail with one obviously-correct answer given the codebase's existing patterns (naming a variable, extracting a duplicate); it's already resolved by a project doc.
- **Never guess an API, method, or parameter** that hasn't been verified against real code or official documentation ([sources-policy](sources-policy.md)) — that's always a case to check, never to fabricate.
- If proceeding on a judgment call rather than asking, state the assumption explicitly instead of deciding silently.
