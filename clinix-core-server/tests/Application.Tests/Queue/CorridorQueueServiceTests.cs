using ClinixCore.Application.Queue;
using ClinixCore.Domain;
using ClinixCore.Domain.Corridors;
using ClinixCore.Domain.MedicCorridorAssignments;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Application.Tests.Queue;

public sealed class CorridorQueueServiceTests
{
    private readonly Mock<ICorridorRepository> _corridorRepositoryMock = new();
    private readonly Mock<IMedicCorridorAssignmentRepository> _medicCorridorAssignmentRepositoryMock = new();
    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly Mock<IMedicQueueSnapshotBuilder> _medicQueueSnapshotBuilderMock = new();
    private readonly CorridorQueueService _sut;

    public CorridorQueueServiceTests()
    {
        _sut = new CorridorQueueService(
            _corridorRepositoryMock.Object,
            _medicCorridorAssignmentRepositoryMock.Object,
            _userRepositoryMock.Object,
            _medicQueueSnapshotBuilderMock.Object);
    }

    private static User Medic(Guid id, string firstName) =>
        new(id, firstName, "Medic", $"{firstName.ToLowerInvariant()}@example.com", "hash", Role.Medic, createdBy: null, consultingRoomNumber: 1);

    private static MedicCorridorAssignment Assignment(Guid medicId, Guid corridorId) =>
        new(Guid.NewGuid(), medicId, corridorId, Guid.NewGuid(), DateTimeOffset.UtcNow);

    [Fact]
    public async Task Given_CorridorDoesNotExist_When_GetQueueAsync_Then_ThrowsCorridorNotFoundExceptionWithoutBuildingAnySnapshot()
    {
        // Given
        var corridorId = Guid.NewGuid();
        _corridorRepositoryMock.Setup(repository => repository.FindByIdAsync(corridorId, It.IsAny<CancellationToken>())).ReturnsAsync((Corridor?)null);

        // When
        var act = () => _sut.GetQueueAsync(corridorId, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<CorridorNotFoundException>(act);
        _medicQueueSnapshotBuilderMock.Verify(
            builder => builder.BuildAsync(It.IsAny<IReadOnlyList<User>>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_ThreeAssignmentsWhereTheMiddleMedicCannotBeResolved_When_GetQueueAsync_Then_BuildsSnapshotsForOnlyTheResolvedMedicsInAssignmentOrder()
    {
        // Given
        var corridorId = Guid.NewGuid();
        var firstMedic = Medic(Guid.NewGuid(), "Ana");
        var unresolvableMedicId = Guid.NewGuid();
        var lastMedic = Medic(Guid.NewGuid(), "Bruno");
        _corridorRepositoryMock
            .Setup(repository => repository.FindByIdAsync(corridorId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Corridor(corridorId, "North", Guid.NewGuid(), DateTimeOffset.UtcNow));
        _medicCorridorAssignmentRepositoryMock
            .Setup(repository => repository.ListAllByCorridorAsync(corridorId, It.IsAny<CancellationToken>()))
            .ReturnsAsync([Assignment(firstMedic.Id, corridorId), Assignment(unresolvableMedicId, corridorId), Assignment(lastMedic.Id, corridorId)]);

        // Returned deliberately out of assignment order, so the test proves the service re-orders
        // by assignment rather than trusting the repository's own order.
        _userRepositoryMock
            .Setup(repository => repository.FindByIdsAsync(It.IsAny<IReadOnlyList<Guid>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([lastMedic, firstMedic]);

        IReadOnlyList<User>? medicsPassedToBuilder = null;
        var snapshots = new List<MedicQueueResponse>
        {
            new(firstMedic.Id, firstMedic.FirstName, firstMedic.LastName, 1, CurrentPatient: null, WaitingQueue: []),
            new(lastMedic.Id, lastMedic.FirstName, lastMedic.LastName, 1, CurrentPatient: null, WaitingQueue: [])
        };
        _medicQueueSnapshotBuilderMock
            .Setup(builder => builder.BuildAsync(It.IsAny<IReadOnlyList<User>>(), It.IsAny<CancellationToken>()))
            .Callback<IReadOnlyList<User>, CancellationToken>((medics, _) => medicsPassedToBuilder = medics)
            .ReturnsAsync(snapshots);

        // When
        var response = await _sut.GetQueueAsync(corridorId, CancellationToken.None);

        // Then
        Assert.NotNull(medicsPassedToBuilder);
        Assert.Equal([firstMedic, lastMedic], medicsPassedToBuilder);
        Assert.Equal(corridorId, response.CorridorId);
        Assert.Same(snapshots, response.Medics);
    }
}
