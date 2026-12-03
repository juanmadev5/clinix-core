using ClinixCore.Application.MedicCorridorAssignments;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Corridors;
using ClinixCore.Domain.MedicCorridorAssignments;
using ClinixCore.Domain.Medics;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Application.Tests.MedicCorridorAssignments;

public sealed class MedicCorridorAssignmentServiceTests
{
    private readonly Mock<IMedicCorridorAssignmentRepository> _medicCorridorAssignmentRepositoryMock = new();
    private readonly Mock<ICorridorRepository> _corridorRepositoryMock = new();
    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly Mock<IAuditLogger> _auditLoggerMock = new();
    private readonly MedicCorridorAssignmentService _sut;

    public MedicCorridorAssignmentServiceTests()
    {
        _sut = new MedicCorridorAssignmentService(
            _medicCorridorAssignmentRepositoryMock.Object,
            _corridorRepositoryMock.Object,
            _userRepositoryMock.Object,
            _auditLoggerMock.Object);
    }

    private static Corridor Corridor() => new(Guid.NewGuid(), "North Wing", Guid.NewGuid(), DateTimeOffset.UtcNow);

    [Fact]
    public async Task Given_CorridorDoesNotExist_When_AssignMedicAsync_Then_ThrowsCorridorNotFoundExceptionWithoutAssigning()
    {
        // Given
        var corridorId = Guid.NewGuid();
        _corridorRepositoryMock.Setup(repository => repository.FindByIdAsync(corridorId, It.IsAny<CancellationToken>())).ReturnsAsync((Corridor?)null);
        var request = new CreateMedicCorridorAssignmentRequest(Guid.NewGuid());

        // When
        var act = () => _sut.AssignMedicAsync(corridorId, request, Guid.NewGuid(), Role.Display, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<CorridorNotFoundException>(act);
        _medicCorridorAssignmentRepositoryMock.Verify(
            repository => repository.AssignAsync(It.IsAny<MedicCorridorAssignment>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_MedicIdDoesNotResolveToAMedicAccount_When_AssignMedicAsync_Then_ThrowsMedicNotFoundException()
    {
        // Given
        var corridor = Corridor();
        _corridorRepositoryMock.Setup(repository => repository.FindByIdAsync(corridor.Id, It.IsAny<CancellationToken>())).ReturnsAsync(corridor);
        var nonMedicAccount = new User(Guid.NewGuid(), "Rita", "Reception", "rita@example.com", "hash", Role.Reception, createdBy: null);
        _userRepositoryMock.Setup(repository => repository.FindByIdAsync(nonMedicAccount.Id, It.IsAny<CancellationToken>())).ReturnsAsync(nonMedicAccount);
        var request = new CreateMedicCorridorAssignmentRequest(nonMedicAccount.Id);

        // When
        var act = () => _sut.AssignMedicAsync(corridor.Id, request, Guid.NewGuid(), Role.Display, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<MedicNotFoundException>(act);
        _medicCorridorAssignmentRepositoryMock.Verify(
            repository => repository.AssignAsync(It.IsAny<MedicCorridorAssignment>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_MedicHasNoConsultingRoomNumberAssigned_When_AssignMedicAsync_Then_ThrowsMedicNotEligibleForCorridorAssignmentException()
    {
        // Given
        var corridor = Corridor();
        _corridorRepositoryMock.Setup(repository => repository.FindByIdAsync(corridor.Id, It.IsAny<CancellationToken>())).ReturnsAsync(corridor);
        var medicWithoutConsultingRoomNumber = new User(Guid.NewGuid(), "Mia", "Medic", "medic@example.com", "hash", Role.Medic, createdBy: null);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(medicWithoutConsultingRoomNumber.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(medicWithoutConsultingRoomNumber);
        var request = new CreateMedicCorridorAssignmentRequest(medicWithoutConsultingRoomNumber.Id);

        // When
        var act = () => _sut.AssignMedicAsync(corridor.Id, request, Guid.NewGuid(), Role.Display, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<MedicNotEligibleForCorridorAssignmentException>(act);
        _medicCorridorAssignmentRepositoryMock.Verify(
            repository => repository.AssignAsync(It.IsAny<MedicCorridorAssignment>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_EligibleMedic_When_AssignMedicAsync_Then_AssignsAndAudits()
    {
        // Given
        var corridor = Corridor();
        _corridorRepositoryMock.Setup(repository => repository.FindByIdAsync(corridor.Id, It.IsAny<CancellationToken>())).ReturnsAsync(corridor);
        var eligibleMedic = new User(
            Guid.NewGuid(), "Mia", "Medic", "medic@example.com", "hash", Role.Medic, createdBy: null, consultingRoomNumber: 7);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(eligibleMedic.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(eligibleMedic);
        var actingUserId = Guid.NewGuid();
        var request = new CreateMedicCorridorAssignmentRequest(eligibleMedic.Id);

        // When
        var response = await _sut.AssignMedicAsync(corridor.Id, request, actingUserId, Role.Display, CancellationToken.None);

        // Then
        Assert.Equal(corridor.Id, response.CorridorId);
        Assert.Equal(eligibleMedic.Id, response.MedicId);
        _medicCorridorAssignmentRepositoryMock.Verify(
            repository => repository.AssignAsync(
                It.Is<MedicCorridorAssignment>(assignment => assignment.MedicId == eligibleMedic.Id && assignment.CorridorId == corridor.Id),
                It.IsAny<CancellationToken>()),
            Times.Once);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.MedicCorridorAssignmentCreated
                && auditEvent.ActorId == actingUserId
                && auditEvent.ActorRole == Role.Display
                && auditEvent.TargetId == eligibleMedic.Id
                && auditEvent.TargetType == AuditTargetTypes.MedicCorridorAssignment)),
            Times.Once);
    }

    [Fact]
    public async Task Given_EligibleMedicsListing_When_ListEligibleMedicsAsync_Then_QueriesOnlyActiveMedicsWithAConsultingRoomNumber()
    {
        // Given
        _userRepositoryMock
            .Setup(repository => repository.ListAsync(It.IsAny<UserListFilter>(), It.IsAny<int>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        _medicCorridorAssignmentRepositoryMock
            .Setup(repository => repository.FindByMedicsAsync(It.IsAny<IReadOnlyList<Guid>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);

        // When
        await _sut.ListEligibleMedicsAsync(1, 20, CancellationToken.None);

        // Then
        _userRepositoryMock.Verify(
            repository => repository.ListAsync(
                It.Is<UserListFilter>(filter =>
                    filter.Role == Role.Medic && filter.IsActive == true && filter.HasConsultingRoomNumber == true && filter.CreatedBy == null),
                1,
                20,
                It.IsAny<CancellationToken>()),
            Times.Once);
        _userRepositoryMock.Verify(
            repository => repository.CountAsync(
                It.Is<UserListFilter>(filter =>
                    filter.Role == Role.Medic && filter.IsActive == true && filter.HasConsultingRoomNumber == true && filter.CreatedBy == null),
                It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task Given_OneEligibleMedicAssignedAndOneNot_When_ListEligibleMedicsAsync_Then_EachCarriesItsOwnCurrentCorridorOrNull()
    {
        // Given
        var assignedMedic = new User(
            Guid.NewGuid(), "Ana", "Alvarez", "ana@example.com", "hash", Role.Medic, createdBy: null, consultingRoomNumber: 3);
        var unassignedMedic = new User(
            Guid.NewGuid(), "Bruno", "Benitez", "bruno@example.com", "hash", Role.Medic, createdBy: null, consultingRoomNumber: 5);
        var corridorId = Guid.NewGuid();
        var assignment = new MedicCorridorAssignment(Guid.NewGuid(), assignedMedic.Id, corridorId, Guid.NewGuid(), DateTimeOffset.UtcNow);
        _userRepositoryMock
            .Setup(repository => repository.ListAsync(It.IsAny<UserListFilter>(), It.IsAny<int>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([assignedMedic, unassignedMedic]);
        _userRepositoryMock
            .Setup(repository => repository.CountAsync(It.IsAny<UserListFilter>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(2);
        _medicCorridorAssignmentRepositoryMock
            .Setup(repository => repository.FindByMedicsAsync(
                It.Is<IReadOnlyList<Guid>>(medicIds => medicIds.SequenceEqual(new[] { assignedMedic.Id, unassignedMedic.Id })),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync([assignment]);

        // When
        var response = await _sut.ListEligibleMedicsAsync(1, 20, CancellationToken.None);

        // Then
        Assert.Equal(2, response.TotalCount);
        Assert.Equal(
            [
                new CorridorEligibleMedicResponse(assignedMedic.Id, "Ana", "Alvarez", 3, corridorId),
                new CorridorEligibleMedicResponse(unassignedMedic.Id, "Bruno", "Benitez", 5, null),
            ],
            response.Items);
    }
}
