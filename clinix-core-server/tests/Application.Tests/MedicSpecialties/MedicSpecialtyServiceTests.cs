using ClinixCore.Application.MedicSpecialties;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.MedicSpecialties;
using ClinixCore.Domain.Medics;
using ClinixCore.Domain.Specialties;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Application.Tests.MedicSpecialties;

public sealed class MedicSpecialtyServiceTests
{
    private readonly Mock<IMedicSpecialtyRepository> _medicSpecialtyRepositoryMock = new();
    private readonly Mock<ISpecialtyRepository> _specialtyRepositoryMock = new();
    private readonly Mock<IMedicAccessGuard> _medicAccessGuardMock = new();
    private readonly Mock<IAuditLogger> _auditLoggerMock = new();
    private readonly MedicSpecialtyService _sut;

    public MedicSpecialtyServiceTests()
    {
        _sut = new MedicSpecialtyService(
            _medicSpecialtyRepositoryMock.Object,
            _specialtyRepositoryMock.Object,
            _medicAccessGuardMock.Object,
            _auditLoggerMock.Object);
    }

    [Fact]
    public async Task Given_AccessGuardRejectsConfiguration_When_ReplaceSpecialtiesAsync_Then_PropagatesWithoutCheckingSpecialtiesOrPersisting()
    {
        // Given
        var medicId = Guid.NewGuid();
        var request = new ReplaceMedicSpecialtiesRequest([new MedicSpecialtyEnablementRequest(Guid.NewGuid(), 30)]);
        _medicAccessGuardMock
            .Setup(guard => guard.EnsureCanConfigureAsync(medicId, It.IsAny<Guid>(), It.IsAny<Role>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new MedicConfigurationNotAllowedException());

        // When
        var act = () => _sut.ReplaceSpecialtiesAsync(medicId, request, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<MedicConfigurationNotAllowedException>(act);
        _specialtyRepositoryMock.Verify(
            repository => repository.FindByIdsAsync(It.IsAny<IReadOnlyList<Guid>>(), It.IsAny<CancellationToken>()),
            Times.Never);
        _medicSpecialtyRepositoryMock.Verify(
            repository => repository.ReplaceSpecialtiesAsync(It.IsAny<Guid>(), It.IsAny<IReadOnlyList<MedicSpecialty>>(), It.IsAny<CancellationToken>()),
            Times.Never);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_RequestReferencesASpecialtyIdThatDoesNotExist_When_ReplaceSpecialtiesAsync_Then_ThrowsUnknownSpecialtyExceptionWithoutPersisting()
    {
        // Given - only one of the two requested specialty ids actually exists.
        var medicId = Guid.NewGuid();
        var existingSpecialtyId = Guid.NewGuid();
        var unknownSpecialtyId = Guid.NewGuid();
        var request = new ReplaceMedicSpecialtiesRequest(
        [
            new MedicSpecialtyEnablementRequest(existingSpecialtyId, 30),
            new MedicSpecialtyEnablementRequest(unknownSpecialtyId, 30)
        ]);
        _specialtyRepositoryMock
            .Setup(repository => repository.FindByIdsAsync(It.IsAny<IReadOnlyList<Guid>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([new Specialty(existingSpecialtyId, "Cardiología", Guid.NewGuid(), DateTimeOffset.UtcNow)]);

        // When
        var act = () => _sut.ReplaceSpecialtiesAsync(medicId, request, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<UnknownSpecialtyException>(act);
        _medicSpecialtyRepositoryMock.Verify(
            repository => repository.ReplaceSpecialtiesAsync(It.IsAny<Guid>(), It.IsAny<IReadOnlyList<MedicSpecialty>>(), It.IsAny<CancellationToken>()),
            Times.Never);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_PermittedReplaceWithExistingSpecialties_When_ReplaceSpecialtiesAsync_Then_PersistsAndReturnsWithNames()
    {
        // Given
        var medicId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        var cardiologyId = Guid.NewGuid();
        var pediatricsId = Guid.NewGuid();
        var request = new ReplaceMedicSpecialtiesRequest(
        [
            new MedicSpecialtyEnablementRequest(cardiologyId, 30),
            new MedicSpecialtyEnablementRequest(pediatricsId, 20)
        ]);
        _specialtyRepositoryMock
            .Setup(repository => repository.FindByIdsAsync(It.IsAny<IReadOnlyList<Guid>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(
            [
                new Specialty(cardiologyId, "Cardiología", Guid.NewGuid(), DateTimeOffset.UtcNow),
                new Specialty(pediatricsId, "Pediatría", Guid.NewGuid(), DateTimeOffset.UtcNow)
            ]);

        IReadOnlyList<MedicSpecialty>? persistedSpecialties = null;
        _medicSpecialtyRepositoryMock
            .Setup(repository => repository.ReplaceSpecialtiesAsync(medicId, It.IsAny<IReadOnlyList<MedicSpecialty>>(), It.IsAny<CancellationToken>()))
            .Callback<Guid, IReadOnlyList<MedicSpecialty>, CancellationToken>((_, specialties, _) => persistedSpecialties = specialties)
            .Returns(Task.CompletedTask);

        // When
        var response = await _sut.ReplaceSpecialtiesAsync(medicId, request, actingUserId, Role.Admin, CancellationToken.None);

        // Then
        Assert.NotNull(persistedSpecialties);
        Assert.Equal(2, persistedSpecialties!.Count);
        Assert.All(persistedSpecialties, specialty => Assert.Equal(medicId, specialty.MedicId));

        Assert.Equal(2, response.Count);
        Assert.Contains(response, item => item.SpecialtyId == cardiologyId && item.SpecialtyName == "Cardiología" && item.ConsultationDurationMinutes == 30);
        Assert.Contains(response, item => item.SpecialtyId == pediatricsId && item.SpecialtyName == "Pediatría" && item.ConsultationDurationMinutes == 20);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.MedicSpecialtyReplaced
                && auditEvent.ActorId == actingUserId
                && auditEvent.ActorRole == Role.Admin
                && auditEvent.TargetId == medicId
                && auditEvent.TargetType == AuditTargetTypes.Medic)),
            Times.Once);
    }

    [Fact]
    public async Task Given_AccessGuardRejectsView_When_GetSpecialtiesAsync_Then_PropagatesWithoutFetching()
    {
        // Given
        var medicId = Guid.NewGuid();
        _medicAccessGuardMock
            .Setup(guard => guard.EnsureCanViewAsync(medicId, It.IsAny<Guid>(), It.IsAny<Role>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new MedicConfigurationNotAllowedException());

        // When
        var act = () => _sut.GetSpecialtiesAsync(medicId, Guid.NewGuid(), Role.Reception, page: 1, pageSize: 20, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<MedicConfigurationNotAllowedException>(act);
        _medicSpecialtyRepositoryMock.Verify(
            repository => repository.GetSpecialtiesAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task Given_MedicHasNoEnabledSpecialties_When_GetSpecialtiesAsync_Then_ReturnsEmptyList()
    {
        // Given
        var medicId = Guid.NewGuid();
        _medicSpecialtyRepositoryMock
            .Setup(repository => repository.GetSpecialtiesAsync(medicId, It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        _specialtyRepositoryMock
            .Setup(repository => repository.FindByIdsAsync(It.IsAny<IReadOnlyList<Guid>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);

        // When
        var response = await _sut.GetSpecialtiesAsync(medicId, Guid.NewGuid(), Role.Admin, page: 1, pageSize: 20, CancellationToken.None);

        // Then
        Assert.Empty(response.Items);
    }
}
