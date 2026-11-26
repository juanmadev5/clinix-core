using ClinixCore.Application.Medics;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Medics;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Application.Tests.Medics;

public sealed class MedicConsultingRoomNumberServiceTests
{
    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly Mock<IMedicAccessGuard> _medicAccessGuardMock = new();
    private readonly Mock<IAuditLogger> _auditLoggerMock = new();
    private readonly MedicConsultingRoomNumberService _sut;

    public MedicConsultingRoomNumberServiceTests()
    {
        _sut = new MedicConsultingRoomNumberService(_userRepositoryMock.Object, _medicAccessGuardMock.Object, _auditLoggerMock.Object);
    }

    [Fact]
    public async Task Given_AccessGuardRejectsConfiguration_When_AssignConsultingRoomNumberAsync_Then_PropagatesWithoutPersisting()
    {
        // Given
        var medicId = Guid.NewGuid();
        var request = new AssignConsultingRoomNumberRequest(5);
        _medicAccessGuardMock
            .Setup(guard => guard.EnsureCanConfigureAsync(medicId, It.IsAny<Guid>(), It.IsAny<Role>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new MedicConfigurationNotAllowedException());

        // When
        var act = () => _sut.AssignConsultingRoomNumberAsync(medicId, request, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<MedicConfigurationNotAllowedException>(act);
        _userRepositoryMock.Verify(repository => repository.UpdateAsync(It.IsAny<User>(), It.IsAny<CancellationToken>()), Times.Never);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_PermittedAssignment_When_AssignConsultingRoomNumberAsync_Then_PersistsNumberOnTheMedicAndAudits()
    {
        // Given
        var medicId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        var medic = new User(medicId, "Mia", "Medic", "medic@example.com", "hash", Role.Medic, createdBy: null);
        var request = new AssignConsultingRoomNumberRequest(5);
        _userRepositoryMock.Setup(repository => repository.FindByIdAsync(medicId, It.IsAny<CancellationToken>())).ReturnsAsync(medic);

        // When
        var response = await _sut.AssignConsultingRoomNumberAsync(medicId, request, actingUserId, Role.Admin, CancellationToken.None);

        // Then
        Assert.Equal(medicId, response.MedicId);
        Assert.Equal(5, response.ConsultingRoomNumber);
        Assert.Equal(5, medic.ConsultingRoomNumber);
        _userRepositoryMock.Verify(repository => repository.UpdateAsync(medic, It.IsAny<CancellationToken>()), Times.Once);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.MedicConsultingRoomNumberAssigned
                && auditEvent.ActorId == actingUserId
                && auditEvent.ActorRole == Role.Admin
                && auditEvent.TargetId == medicId
                && auditEvent.TargetType == AuditTargetTypes.Medic)),
            Times.Once);
    }

    [Fact]
    public async Task Given_NullConsultingRoomNumberRequest_When_AssignConsultingRoomNumberAsync_Then_ClearsTheMedicsNumber()
    {
        // Given
        var medicId = Guid.NewGuid();
        var medic = new User(medicId, "Mia", "Medic", "medic@example.com", "hash", Role.Medic, createdBy: null, consultingRoomNumber: 3);
        var request = new AssignConsultingRoomNumberRequest(null);
        _userRepositoryMock.Setup(repository => repository.FindByIdAsync(medicId, It.IsAny<CancellationToken>())).ReturnsAsync(medic);

        // When
        var response = await _sut.AssignConsultingRoomNumberAsync(medicId, request, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        Assert.Null(response.ConsultingRoomNumber);
        Assert.Null(medic.ConsultingRoomNumber);
    }
}
