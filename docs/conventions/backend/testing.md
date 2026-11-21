# Testing — Backend (ASP.NET Core)

Stack-specific additions to [testing-principles](../testing-principles.md) — read that first; *when* a test is mandatory is [engineering-principles](../engineering-principles.md)'s `## Testing` section.

## Stack

- **xUnit** as the test runner, **Moq** for mocking, xUnit's own built-in `Assert` for assertions — **no separate assertion library**. FluentAssertions v8+ requires a commercial license (see [dependency-management](../dependency-management.md)'s no-commercial-license rule) — never add it, at any version, without re-checking its license first.
- **Testcontainers for .NET** (`Testcontainers.PostgreSql`, `Testcontainers.Redis`) for integration tests needing a real Postgres/Redis — never the shared manual dev instance described in [local-environment](../local-environment.md). Each integration test class spins up its own ephemeral container.

## Structure — Given-When-Then

- Test method names: `Given_<Context>_When_<Action>_Then_<Outcome>` (e.g. `Given_AppointmentSlotIsTaken_When_Booking_Then_ThrowsSlotUnavailableException`).

```csharp
[Fact]
public async Task Given_AppointmentSlotIsTaken_When_Booking_Then_ThrowsSlotUnavailableException()
{
    // Given
    var slot = AppointmentSlotFixtures.Taken();
    var sut = new AppointmentBookingService(_repositoryMock.Object);

    // When
    var act = () => sut.BookAsync(slot, patientId);

    // Then
    await Assert.ThrowsAsync<SlotUnavailableException>(act);
}
```

## Mocking

- Constructor-injected dependencies: `Moq`.
- Integration tests (Testcontainers, typically a `WebApplicationFactory`-backed test) verify the actual EF Core mapping and DbUp-applied schema against real Postgres — reserved for the logic [engineering-principles](../engineering-principles.md) flags as mandatory to test (role/permission checks, slot calculation, queue state transitions), not blanket coverage of every repository method.
