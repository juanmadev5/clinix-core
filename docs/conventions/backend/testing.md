# Testing — Backend (Spring Boot)

Stack-specific additions to [testing-principles](../testing-principles.md) — read that first; *when* a test is mandatory is [engineering-principles](../engineering-principles.md)'s `## Testing` section.

## Stack

- **JUnit 5 + Mockito** (`spring-boot-starter-test`) + AssertJ for assertions (`assertThat(result).isEqualTo(...)`).
- **Testcontainers** for integration tests needing a real Postgres/Redis — never the shared manual dev instance (`local-postgres`/`local-redis`) described in [local-environment](../local-environment.md). Postgres uses the dedicated `testcontainers-postgresql` module (already a dependency); Redis has no dedicated official module, so a plain `GenericContainer` pointed at a `redis` image. Each integration test class spins up its own ephemeral container via `@Testcontainers` + `@Container`.

## Structure — Given-When-Then

- Test method names: `given<Context>_when<Action>_then<Outcome>` (e.g. `given_appointmentSlotIsTaken_when_booking_then_throwsSlotUnavailableException`).

```java
@Test
void given_appointmentSlotIsTaken_when_booking_then_throwsSlotUnavailableException() {
    // Given
    var slot = AppointmentSlotFixtures.taken();
    var sut = new AppointmentBookingService(repositoryMock);

    // When
    ThrowingCallable act = () -> sut.book(slot, patientId);

    // Then
    assertThatThrownBy(act).isInstanceOf(SlotUnavailableException.class);
}
```

## Mocking

- Constructor-injected dependencies: `@Mock` + `@InjectMocks`, or `Mockito.mock(...)`.
- Integration tests (Testcontainers, typically `@SpringBootTest`) verify the actual Spring Data JPA mapping and Flyway-applied schema against real Postgres — reserved for the logic [engineering-principles](../engineering-principles.md) flags as mandatory to test (role/permission checks, slot calculation, queue state transitions), not blanket coverage of every repository method.
