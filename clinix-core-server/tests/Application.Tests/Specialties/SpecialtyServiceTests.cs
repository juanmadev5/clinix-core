using ClinixCore.Application.Specialties;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Specialties;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Application.Tests.Specialties;

public sealed class SpecialtyServiceTests
{
    private readonly Mock<ISpecialtyRepository> _specialtyRepositoryMock = new();
    private readonly Mock<IInstitutionModeProvider> _institutionModeProviderMock = new();
    private readonly Mock<IAuditLogger> _auditLoggerMock = new();
    private readonly SpecialtyService _sut;

    public SpecialtyServiceTests()
    {
        _sut = new SpecialtyService(_specialtyRepositoryMock.Object, _institutionModeProviderMock.Object, _auditLoggerMock.Object);
    }

    private static CreateSpecialtyRequest ValidRequest(string name = "Cardiología") => new(name);

    [Theory]
    [InlineData(Role.SysAdmin)]
    [InlineData(Role.Special)]
    [InlineData(Role.Reception)]
    [InlineData(Role.Display)]
    public async Task Given_ActingRoleThatCanNeverCreateASpecialty_When_CreateSpecialtyAsync_Then_ThrowsSpecialtyCreationNotAllowedException(
        Role actingUserRole)
    {
        // Given
        var request = ValidRequest();

        // When
        var act = () => _sut.CreateSpecialtyAsync(request, Guid.NewGuid(), actingUserRole, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<SpecialtyCreationNotAllowedException>(act);
        _specialtyRepositoryMock.Verify(
            repository => repository.ExistsByNormalizedNameAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task Given_ActingRoleIsAdmin_When_CreateSpecialtyAsync_Then_IsAllowedRegardlessOfAdminExistence()
    {
        // Given
        var request = ValidRequest();
        _specialtyRepositoryMock
            .Setup(repository => repository.ExistsByNormalizedNameAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        // When
        var response = await _sut.CreateSpecialtyAsync(request, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        Assert.Equal(request.Name, response.Name);
        _institutionModeProviderMock.Verify(
            provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task Given_NoAdminAccountExists_When_MedicCreatesSpecialty_Then_IsAllowed()
    {
        // Given - the lone médico of an independent practice, the only medic that can ever exist
        // while no admin account exists anywhere.
        var request = ValidRequest();
        _institutionModeProviderMock
            .Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);
        _specialtyRepositoryMock
            .Setup(repository => repository.ExistsByNormalizedNameAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        // When
        var response = await _sut.CreateSpecialtyAsync(request, Guid.NewGuid(), Role.Medic, CancellationToken.None);

        // Then
        Assert.Equal(request.Name, response.Name);
    }

    [Fact]
    public async Task Given_AdminAccountExists_When_MedicCreatesSpecialty_Then_ThrowsSpecialtyCreationNotAllowedException()
    {
        // Given - clinic mode: an admin already exists, so this is no longer the one médico
        // allowed to self-configure.
        var request = ValidRequest();
        _institutionModeProviderMock
            .Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        // When
        var act = () => _sut.CreateSpecialtyAsync(request, Guid.NewGuid(), Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<SpecialtyCreationNotAllowedException>(act);
        _specialtyRepositoryMock.Verify(
            repository => repository.ExistsByNormalizedNameAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task Given_PermittedCreationWithDuplicateName_When_CreateSpecialtyAsync_Then_ThrowsSpecialtyNameAlreadyRegisteredException()
    {
        // Given
        var request = ValidRequest();
        _specialtyRepositoryMock
            .Setup(repository => repository.ExistsByNormalizedNameAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        // When
        var act = () => _sut.CreateSpecialtyAsync(request, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<SpecialtyNameAlreadyRegisteredException>(act);
        _specialtyRepositoryMock.Verify(
            repository => repository.AddAsync(It.IsAny<Specialty>(), It.IsAny<CancellationToken>()),
            Times.Never);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_DisallowedActingRoleWithDuplicateName_When_CreateSpecialtyAsync_Then_RejectsOnPermissionWithoutCheckingName()
    {
        // Given - reception can never create a specialty, regardless of whether the name is
        // already taken; the permission check must run first so a 403 never leaks name state.
        var request = ValidRequest();

        // When
        var act = () => _sut.CreateSpecialtyAsync(request, Guid.NewGuid(), Role.Reception, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<SpecialtyCreationNotAllowedException>(act);
        _specialtyRepositoryMock.Verify(
            repository => repository.ExistsByNormalizedNameAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task Given_PermittedCreationWithMixedCaseName_When_CreateSpecialtyAsync_Then_ChecksAgainstLowercasedTrimmedName()
    {
        // Given - "Cardiología" and "cardiología" must collide, so the existence check always
        // compares against the trimmed, lowercased form, even though the persisted Name keeps the
        // casing it was entered with.
        var request = new CreateSpecialtyRequest("  Cardiología  ");
        _specialtyRepositoryMock
            .Setup(repository => repository.ExistsByNormalizedNameAsync("cardiología", It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        Specialty? persistedSpecialty = null;
        _specialtyRepositoryMock
            .Setup(repository => repository.AddAsync(It.IsAny<Specialty>(), It.IsAny<CancellationToken>()))
            .Callback<Specialty, CancellationToken>((specialty, _) => persistedSpecialty = specialty)
            .Returns(Task.CompletedTask);

        var actingUserId = Guid.NewGuid();

        // When
        var response = await _sut.CreateSpecialtyAsync(request, actingUserId, Role.Admin, CancellationToken.None);

        // Then
        Assert.NotNull(persistedSpecialty);
        Assert.Equal("Cardiología", persistedSpecialty!.Name);
        Assert.Equal(actingUserId, persistedSpecialty.CreatedBy);
        Assert.Equal("Cardiología", response.Name);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.SpecialtyCreated
                && auditEvent.ActorId == actingUserId
                && auditEvent.ActorRole == Role.Admin
                && auditEvent.TargetId == persistedSpecialty.Id
                && auditEvent.TargetType == AuditTargetTypes.Specialty)),
            Times.Once);
    }

    [Fact]
    public async Task Given_PageAndPageSizeWithinRange_When_ListSpecialtiesAsync_Then_ReturnsRequestedPageWithTotals()
    {
        // Given
        var specialties = new List<Specialty>
        {
            new(Guid.NewGuid(), "Cardiología", Guid.NewGuid(), DateTimeOffset.UtcNow),
            new(Guid.NewGuid(), "Pediatría", Guid.NewGuid(), DateTimeOffset.UtcNow)
        };
        _specialtyRepositoryMock
            .Setup(repository => repository.ListAsync(2, 10, It.IsAny<CancellationToken>()))
            .ReturnsAsync(specialties);
        _specialtyRepositoryMock
            .Setup(repository => repository.CountAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(12);

        // When
        var response = await _sut.ListSpecialtiesAsync(2, 10, CancellationToken.None);

        // Then
        Assert.Equal(2, response.Items.Count);
        Assert.Equal(2, response.Page);
        Assert.Equal(10, response.PageSize);
        Assert.Equal(12, response.TotalCount);
        Assert.Equal(2, response.TotalPages);
    }

    [Theory]
    [InlineData(0, 1)]
    [InlineData(-5, 1)]
    public async Task Given_PageBelowOne_When_ListSpecialtiesAsync_Then_ClampsToPageOne(int requestedPage, int expectedPage)
    {
        // Given
        _specialtyRepositoryMock
            .Setup(repository => repository.ListAsync(expectedPage, It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        _specialtyRepositoryMock
            .Setup(repository => repository.CountAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(0);

        // When
        var response = await _sut.ListSpecialtiesAsync(requestedPage, 20, CancellationToken.None);

        // Then
        Assert.Equal(expectedPage, response.Page);
    }

    [Theory]
    [InlineData(0, 1)]
    [InlineData(1000, 100)]
    public async Task Given_PageSizeOutsideAllowedRange_When_ListSpecialtiesAsync_Then_ClampsToAllowedRange(
        int requestedPageSize, int expectedPageSize)
    {
        // Given
        _specialtyRepositoryMock
            .Setup(repository => repository.ListAsync(It.IsAny<int>(), expectedPageSize, It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        _specialtyRepositoryMock
            .Setup(repository => repository.CountAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(0);

        // When
        var response = await _sut.ListSpecialtiesAsync(1, requestedPageSize, CancellationToken.None);

        // Then
        Assert.Equal(expectedPageSize, response.PageSize);
    }
}
