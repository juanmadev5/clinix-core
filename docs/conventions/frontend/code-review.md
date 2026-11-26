# Code Review — Frontend (React)

Stack-specific additions to [code-review](../code-review.md) — read that first; this note only adds what's specific to this stack.

## Performance

- Unnecessary re-renders, missing memoization on expensive computations, unpaginated large payloads rendered without virtualization.

## Security

On top of [code-review](../code-review.md)'s checklist:

- Broken access control — a route reachable without the matching role guard (authentication alone isn't enough; see [architecture-principles](architecture-principles.md)'s routing note).
- Sensitive data exposure — secrets/tokens hardcoded, logged, or stored in `localStorage`/`sessionStorage` (the one stated, accepted exception for the JWT itself is documented in [coding-standards](coding-standards.md) — flag any OTHER token/secret stored that way as a real finding, and flag a regression if the JWT itself ever moves to `localStorage`).
- XSS — unescaped user content via `dangerouslySetInnerHTML`, untrusted URLs passed straight into `href`/`src`.

## Anti-patterns to always flag

- **A backend DTO (snake_case wire shape) rendered straight into a component** instead of going through the feature's view-model mapper — see [architecture-principles](architecture-principles.md)'s mock-layer section; this applies whether the data came from a mock or a real fetch.
- Enums persisted/transmitted by ordinal instead of name.
- Route paths/params in a language other than English.
- A mock service implementation that doesn't match its backend README's actual documented shape (wrong field names, missing an error case the backend documents) — this specifically defeats the whole point of the mock-now/swap-later plan, since the swap stops being a one-line change if the mock quietly drifted from the real contract.

## Comment format

State the fix, not just the problem — "extract this into a custom hook" beats "this component is too big."
