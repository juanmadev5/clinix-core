using ClinixCore.Application.MedicSchedules;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.MedicSchedules;
using ClinixCore.Domain.Medics;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Application.Tests.MedicSchedules;

public sealed class MedicScheduleServiceTests
{
    private readonly Mock<IMedicScheduleRepository> _medicScheduleRepositoryMock = new();
    private readonly Mock<IMedicAccessGuard> _medicAccessGuardMock = new();
    private readonly Mock<IAuditLogger> _auditLoggerMock = new();
    private readonly MedicScheduleService _sut;

    public MedicScheduleServiceTests()
    {
        _sut = new MedicScheduleService(_medicScheduleRepositoryMock.Object, _medicAccessGuardMock.Object, _auditLoggerMock.Object);
    }

    private static ScheduleBlockRequest Block(DayOfWeek dayOfWeek, string startTime, string endTime) =>
        new(dayOfWeek, TimeOnly.Parse(startTime), TimeOnly.Parse(endTime));

    [Fact]
    public async Task Given_AccessGuardRejectsConfiguration_When_ReplaceScheduleAsync_Then_PropagatesWithoutCheckingOverlapsOrPersisting()
    {
        // Given
        var medicId = Guid.NewGuid();
        var request = new ReplaceMedicScheduleRequest([Block(DayOfWeek.Monday, "09:00", "13:00")]);
        _medicAccessGuardMock
            .Setup(guard => guard.EnsureCanConfigureAsync(medicId, It.IsAny<Guid>(), It.IsAny<Role>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new MedicConfigurationNotAllowedException());

        // When
        var act = () => _sut.ReplaceScheduleAsync(medicId, request, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<MedicConfigurationNotAllowedException>(act);
        _medicScheduleRepositoryMock.Verify(
            repository => repository.ReplaceScheduleAsync(It.IsAny<Guid>(), It.IsAny<IReadOnlyList<MedicScheduleBlock>>(), It.IsAny<CancellationToken>()),
            Times.Never);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_TwoBlocksOnSameDayOverlap_When_ReplaceScheduleAsync_Then_ThrowsScheduleBlockOverlapExceptionWithoutPersisting()
    {
        // Given - 09:00-13:00 and 12:00-15:00 both fall on Monday and overlap between 12:00-13:00.
        var medicId = Guid.NewGuid();
        var request = new ReplaceMedicScheduleRequest(
        [
            Block(DayOfWeek.Monday, "09:00", "13:00"),
            Block(DayOfWeek.Monday, "12:00", "15:00")
        ]);

        // When
        var act = () => _sut.ReplaceScheduleAsync(medicId, request, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<ScheduleBlockOverlapException>(act);
        _medicScheduleRepositoryMock.Verify(
            repository => repository.ReplaceScheduleAsync(It.IsAny<Guid>(), It.IsAny<IReadOnlyList<MedicScheduleBlock>>(), It.IsAny<CancellationToken>()),
            Times.Never);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_TwoBlocksOnSameDayAreBackToBack_When_ReplaceScheduleAsync_Then_IsAllowed()
    {
        // Given - 09:00-13:00 followed immediately by 13:00-17:00: adjacent, not overlapping.
        var medicId = Guid.NewGuid();
        var request = new ReplaceMedicScheduleRequest(
        [
            Block(DayOfWeek.Monday, "09:00", "13:00"),
            Block(DayOfWeek.Monday, "13:00", "17:00")
        ]);

        // When
        var response = await _sut.ReplaceScheduleAsync(medicId, request, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        Assert.Equal(2, response.Count);
    }

    [Fact]
    public async Task Given_OverlappingBlocksFallOnDifferentDays_When_ReplaceScheduleAsync_Then_IsAllowed()
    {
        // Given - same times, but Monday and Tuesday don't interact.
        var medicId = Guid.NewGuid();
        var request = new ReplaceMedicScheduleRequest(
        [
            Block(DayOfWeek.Monday, "09:00", "13:00"),
            Block(DayOfWeek.Tuesday, "09:00", "13:00")
        ]);

        // When
        var response = await _sut.ReplaceScheduleAsync(medicId, request, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        Assert.Equal(2, response.Count);
    }

    [Fact]
    public async Task Given_PermittedReplace_When_ReplaceScheduleAsync_Then_PersistsBlocksScopedToMedicIdAndReturnsThem()
    {
        // Given
        var medicId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        var request = new ReplaceMedicScheduleRequest([Block(DayOfWeek.Monday, "09:00", "13:00")]);

        IReadOnlyList<MedicScheduleBlock>? persistedBlocks = null;
        _medicScheduleRepositoryMock
            .Setup(repository => repository.ReplaceScheduleAsync(medicId, It.IsAny<IReadOnlyList<MedicScheduleBlock>>(), It.IsAny<CancellationToken>()))
            .Callback<Guid, IReadOnlyList<MedicScheduleBlock>, CancellationToken>((_, blocks, _) => persistedBlocks = blocks)
            .Returns(Task.CompletedTask);

        // When
        var response = await _sut.ReplaceScheduleAsync(medicId, request, actingUserId, Role.Admin, CancellationToken.None);

        // Then
        Assert.NotNull(persistedBlocks);
        Assert.Single(persistedBlocks!);
        Assert.Equal(medicId, persistedBlocks![0].MedicId);
        Assert.Single(response);
        Assert.Equal(DayOfWeek.Monday, response[0].DayOfWeek);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.MedicScheduleReplaced
                && auditEvent.ActorId == actingUserId
                && auditEvent.ActorRole == Role.Admin
                && auditEvent.TargetId == medicId
                && auditEvent.TargetType == AuditTargetTypes.Medic)),
            Times.Once);
    }

    [Fact]
    public async Task Given_AccessGuardRejectsView_When_GetScheduleAsync_Then_PropagatesWithoutFetching()
    {
        // Given
        var medicId = Guid.NewGuid();
        _medicAccessGuardMock
            .Setup(guard => guard.EnsureCanViewAsync(medicId, It.IsAny<Guid>(), It.IsAny<Role>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new MedicConfigurationNotAllowedException());

        // When
        var act = () => _sut.GetScheduleAsync(medicId, Guid.NewGuid(), Role.Reception, page: 1, pageSize: 20, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<MedicConfigurationNotAllowedException>(act);
        _medicScheduleRepositoryMock.Verify(
            repository => repository.GetScheduleAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }
}
