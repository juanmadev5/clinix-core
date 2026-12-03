using ClinixCore.Application.Queue;
using ClinixCore.Domain;
using ClinixCore.Domain.Appointments;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Application.Tests.Queue;

public sealed class MedicQueueServiceTests
{
    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly Mock<IMedicQueueSnapshotBuilder> _medicQueueSnapshotBuilderMock = new();
    private readonly MedicQueueService _sut;

    public MedicQueueServiceTests()
    {
        _sut = new MedicQueueService(_userRepositoryMock.Object, _medicQueueSnapshotBuilderMock.Object);
    }

    [Fact]
    public async Task Given_ActingMedicIsNotTheRequestedMedic_When_GetOwnQueueAsync_Then_ThrowsQueueActionNotAllowedExceptionWithoutReadingAnyQueue()
    {
        // Given
        var requestedMedicId = Guid.NewGuid();
        var otherActingMedicId = Guid.NewGuid();

        // When
        var act = () => _sut.GetOwnQueueAsync(requestedMedicId, otherActingMedicId, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<QueueActionNotAllowedException>(act);
        _medicQueueSnapshotBuilderMock.Verify(
            builder => builder.BuildAsync(It.IsAny<IReadOnlyList<User>>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_ActingMedicIsTheRequestedMedic_When_GetOwnQueueAsync_Then_ReturnsThatMedicsOwnSnapshot()
    {
        // Given
        var medicId = Guid.NewGuid();
        var medic = new User(medicId, "Mia", "Medic", "medic@example.com", "hash", Role.Medic, createdBy: null);
        var ownQueue = new MedicQueueResponse(medicId, "Mia", "Medic", ConsultingRoomNumber: null, CurrentPatient: null, WaitingQueue: []);
        _userRepositoryMock.Setup(repository => repository.FindByIdAsync(medicId, It.IsAny<CancellationToken>())).ReturnsAsync(medic);
        _medicQueueSnapshotBuilderMock
            .Setup(builder => builder.BuildAsync(
                It.Is<IReadOnlyList<User>>(medics => medics.Count == 1 && medics[0] == medic),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync([ownQueue]);

        // When
        var response = await _sut.GetOwnQueueAsync(medicId, medicId, CancellationToken.None);

        // Then
        Assert.Same(ownQueue, response);
    }
}
