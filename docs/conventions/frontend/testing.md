# Testing — Frontend (React)

Stack-specific additions to [testing-principles](../testing-principles.md) — read that first; this note covers this stack's own libraries, naming format, and mocking mechanics.

## Stack

**Vitest** (test runner), **React Testing Library** (component tests — query by role/text, never CSS class or internal state), **MSW** (Mock Service Worker, mocks HTTP at the network level instead of mocking `fetch`/`axios` directly). **Playwright** for e2e, once the app has enough of a real flow to warrant it.

## Structure — Given-When-Then

Nested `describe`, the expectation in the innermost `it` — same shape as the backend's own Given-When-Then convention:

```typescript
describe("given an order with no items", () => {
  describe("when submitting the order", () => {
    it("then shows a validation error", async () => {
      // Given
      render(<OrderForm order={{ items: [] }} />);
      // When
      await userEvent.click(screen.getByRole("button", { name: /submit/i }));
      // Then
      expect(screen.getByText(/order has no items/i)).toBeInTheDocument();
    });
  });
});
```

## Mocking

- A hook's own dependencies (a service, another hook) are mocked via `vi.mock(...)`.
- Any actual HTTP call goes through MSW handlers — never mock `fetch`/`axios` directly.
- **During the mock-data phase** (see [architecture-principles](architecture-principles.md)), a feature's service implementation IS the mock — tests for hooks/components that consume it exercise that mock service directly (via `vi.mock`), same as they eventually will against the real one. No separate "test double for the mock" layer.
