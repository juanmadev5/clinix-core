using ClinixCore.Application.Auditing;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Application.Tests.Auditing;

public sealed class AuditEventServiceTests
{
    private readonly Mock<IAuditEventRepository> _auditEventRepositoryMock = new();
    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly AuditEventService _sut;

    public AuditEventServiceTests()
    {
        _sut = new AuditEventService(_auditEventRepositoryMock.Object, _userRepositoryMock.Object);
    }

    [Fact]
    public async Task Given_ActionPrefixActorIdAndDateRange_When_ListAuditEventsAsync_Then_BuildsAMatchingFilter()
    {
        // Given
        var actorId = Guid.NewGuid();
        var from = DateTimeOffset.UtcNow.AddDays(-7);
        var to = DateTimeOffset.UtcNow;

        _auditEventRepositoryMock
            .Setup(repository => repository.ListAsync(
                It.Is<AuditEventListFilter>(filter =>
                    filter.ActionPrefix == "auth."
                    && filter.ActorId == actorId
                    && filter.From == from
                    && filter.To == to),
                1, 20, It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        _auditEventRepositoryMock
            .Setup(repository => repository.CountAsync(It.IsAny<AuditEventListFilter>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(0);

        // When
        await _sut.ListAuditEventsAsync("auth.", actorId, from, to, 1, 20, CancellationToken.None);

        // Then
        _auditEventRepositoryMock.VerifyAll();
    }

    [Fact]
    public async Task Given_PersistedAuditEvents_When_ListAuditEventsAsync_Then_MapsEveryFieldToResponse()
    {
        // Given
        var storedAuditEvent = new StoredAuditEvent(
            Guid.NewGuid(), DateTimeOffset.UtcNow, AuditActions.LoginSucceeded, Guid.NewGuid(), Role.Admin, Guid.NewGuid(), AuditTargetTypes.User);

        _auditEventRepositoryMock
            .Setup(repository => repository.ListAsync(It.IsAny<AuditEventListFilter>(), It.IsAny<int>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([storedAuditEvent]);
        _auditEventRepositoryMock
            .Setup(repository => repository.CountAsync(It.IsAny<AuditEventListFilter>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(1);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdsAsync(It.IsAny<IReadOnlyList<Guid>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);

        // When
        var response = await _sut.ListAuditEventsAsync(null, null, null, null, 1, 20, CancellationToken.None);

        // Then
        var item = Assert.Single(response.Items);
        Assert.Equal(storedAuditEvent.Id, item.Id);
        Assert.Equal(storedAuditEvent.Action, item.Action);
        Assert.Equal(storedAuditEvent.ActorId, item.ActorId);
        Assert.Null(item.ActorEmail);
        Assert.Equal(storedAuditEvent.ActorRole, item.ActorRole);
        Assert.Equal(storedAuditEvent.TargetId, item.TargetId);
        Assert.Equal(storedAuditEvent.TargetType, item.TargetType);
        Assert.Equal(storedAuditEvent.OccurredAt, item.OccurredAt);
    }

    [Fact]
    public async Task Given_EventsFromTwoActorsOneUnresolvableAndOneAnonymous_When_ListAuditEventsAsync_Then_ResolvesEveryActorEmailInOneBatchedLookup()
    {
        // Given
        var resolvableActor = new User(Guid.NewGuid(), "Ada", "Admin", "ada@example.com", "hash", Role.Admin, createdBy: null);
        var unresolvableActorId = Guid.NewGuid();
        var firstEventByResolvableActor = new StoredAuditEvent(
            Guid.NewGuid(), DateTimeOffset.UtcNow, AuditActions.UserCreated, resolvableActor.Id, Role.Admin, Guid.NewGuid(), AuditTargetTypes.User);
        var secondEventByResolvableActor = new StoredAuditEvent(
            Guid.NewGuid(), DateTimeOffset.UtcNow, AuditActions.SpecialtyCreated, resolvableActor.Id, Role.Admin, Guid.NewGuid(), AuditTargetTypes.Specialty);
        var eventByUnresolvableActor = new StoredAuditEvent(
            Guid.NewGuid(), DateTimeOffset.UtcNow, AuditActions.LoginSucceeded, unresolvableActorId, Role.Medic, null, null);
        var anonymousEvent = new StoredAuditEvent(
            Guid.NewGuid(), DateTimeOffset.UtcNow, AuditActions.LoginFailed, null, null, null, null);

        _auditEventRepositoryMock
            .Setup(repository => repository.ListAsync(It.IsAny<AuditEventListFilter>(), It.IsAny<int>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([firstEventByResolvableActor, secondEventByResolvableActor, eventByUnresolvableActor, anonymousEvent]);
        _auditEventRepositoryMock
            .Setup(repository => repository.CountAsync(It.IsAny<AuditEventListFilter>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(4);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdsAsync(It.IsAny<IReadOnlyList<Guid>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([resolvableActor]);

        // When
        var response = await _sut.ListAuditEventsAsync(null, null, null, null, 1, 20, CancellationToken.None);

        // Then
        Assert.Equal(["ada@example.com", "ada@example.com", null, null], response.Items.Select(item => item.ActorEmail));
        _userRepositoryMock.Verify(
            repository => repository.FindByIdsAsync(
                It.Is<IReadOnlyList<Guid>>(actorIds => actorIds.Count == 2 && actorIds.Contains(resolvableActor.Id) && actorIds.Contains(unresolvableActorId)),
                It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Theory]
    [InlineData(0, 1)]
    [InlineData(-5, 1)]
    public async Task Given_PageBelowOne_When_ListAuditEventsAsync_Then_ClampsToPageOne(int requestedPage, int expectedPage)
    {
        // Given
        _auditEventRepositoryMock
            .Setup(repository => repository.ListAsync(It.IsAny<AuditEventListFilter>(), expectedPage, It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        _auditEventRepositoryMock
            .Setup(repository => repository.CountAsync(It.IsAny<AuditEventListFilter>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(0);

        // When
        var response = await _sut.ListAuditEventsAsync(null, null, null, null, requestedPage, 20, CancellationToken.None);

        // Then
        Assert.Equal(expectedPage, response.Page);
    }

    [Theory]
    [InlineData(0, 1)]
    [InlineData(1000, 100)]
    public async Task Given_PageSizeOutsideAllowedRange_When_ListAuditEventsAsync_Then_ClampsToAllowedRange(int requestedPageSize, int expectedPageSize)
    {
        // Given
        _auditEventRepositoryMock
            .Setup(repository => repository.ListAsync(It.IsAny<AuditEventListFilter>(), It.IsAny<int>(), expectedPageSize, It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        _auditEventRepositoryMock
            .Setup(repository => repository.CountAsync(It.IsAny<AuditEventListFilter>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(0);

        // When
        var response = await _sut.ListAuditEventsAsync(null, null, null, null, 1, requestedPageSize, CancellationToken.None);

        // Then
        Assert.Equal(expectedPageSize, response.PageSize);
    }
}
