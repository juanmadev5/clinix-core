using ClinixCore.Application.Patients;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Patients;
using Moq;

namespace ClinixCore.Application.Tests.Patients;

public sealed class PatientServiceTests
{
    private readonly Mock<IPatientRepository> _patientRepositoryMock = new();
    private readonly Mock<IAuditLogger> _auditLoggerMock = new();
    private readonly PatientService _sut;

    public PatientServiceTests()
    {
        _sut = new PatientService(_patientRepositoryMock.Object, _auditLoggerMock.Object);
    }

    private static CreatePatientRequest ValidRequest(
        string fullName = "Ana García",
        string documentId = "12345678",
        string? phone = "+54 11 1234-5678") =>
        new(fullName, documentId, DateOnly.FromDateTime(DateTime.UtcNow.AddYears(-30)), phone);

    [Fact]
    public async Task Given_FullNameAndPhoneWithSurroundingWhitespace_When_RegisterPatientAsync_Then_PersistsTrimmedValues()
    {
        // Given
        var request = ValidRequest("  Ana García  ", phone: "  +54 11 1234-5678  ");
        var actingUserId = Guid.NewGuid();

        _patientRepositoryMock
            .Setup(repository => repository.ExistsByNormalizedDocumentIdAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        Patient? persistedPatient = null;
        _patientRepositoryMock
            .Setup(repository => repository.AddAsync(It.IsAny<Patient>(), It.IsAny<CancellationToken>()))
            .Callback<Patient, CancellationToken>((patient, _) => persistedPatient = patient)
            .Returns(Task.CompletedTask);

        // When
        var response = await _sut.RegisterPatientAsync(request, actingUserId, Role.Reception, CancellationToken.None);

        // Then
        Assert.NotNull(persistedPatient);
        Assert.Equal("Ana García", persistedPatient!.FullName);
        Assert.Equal("+54 11 1234-5678", persistedPatient.Phone);
        Assert.Equal(actingUserId, persistedPatient.CreatedBy);
        Assert.Equal("Ana García", response.FullName);
        Assert.Equal("+54 11 1234-5678", response.Phone);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.PatientCreated
                && auditEvent.ActorId == actingUserId
                && auditEvent.ActorRole == Role.Reception
                && auditEvent.TargetId == persistedPatient.Id
                && auditEvent.TargetType == AuditTargetTypes.Patient)),
            Times.Once);
    }

    [Fact]
    public async Task Given_DocumentIdWithSurroundingWhitespace_When_RegisterPatientAsync_Then_PersistsTrimmedValueButChecksNormalizedForm()
    {
        // Given - "12345678" and "  12345678  " must collide, so the existence check always
        // compares against the trimmed, lowercased form, even though the persisted DocumentId
        // keeps the casing/whitespace-trimmed form it was entered with.
        var request = ValidRequest(documentId: "  AB-12345  ");

        _patientRepositoryMock
            .Setup(repository => repository.ExistsByNormalizedDocumentIdAsync("ab-12345", It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        Patient? persistedPatient = null;
        _patientRepositoryMock
            .Setup(repository => repository.AddAsync(It.IsAny<Patient>(), It.IsAny<CancellationToken>()))
            .Callback<Patient, CancellationToken>((patient, _) => persistedPatient = patient)
            .Returns(Task.CompletedTask);

        // When
        var response = await _sut.RegisterPatientAsync(request, Guid.NewGuid(), Role.Reception, CancellationToken.None);

        // Then
        Assert.Equal("AB-12345", persistedPatient!.DocumentId);
        Assert.Equal("AB-12345", response.DocumentId);
    }

    [Fact]
    public async Task Given_DocumentIdAlreadyRegistered_When_RegisterPatientAsync_Then_ThrowsPatientDocumentIdAlreadyRegisteredException()
    {
        // Given
        var request = ValidRequest();
        _patientRepositoryMock
            .Setup(repository => repository.ExistsByNormalizedDocumentIdAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        // When
        var act = () => _sut.RegisterPatientAsync(request, Guid.NewGuid(), Role.Reception, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientDocumentIdAlreadyRegisteredException>(act);
        _patientRepositoryMock.Verify(
            repository => repository.AddAsync(It.IsAny<Patient>(), It.IsAny<CancellationToken>()),
            Times.Never);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_PhoneIsBlank_When_RegisterPatientAsync_Then_PersistsNullPhone()
    {
        // Given - phone is optional; a caller sending only whitespace should be treated the same
        // as not sending one at all, rather than persisting a meaningless blank string.
        var request = ValidRequest(phone: "   ");

        _patientRepositoryMock
            .Setup(repository => repository.ExistsByNormalizedDocumentIdAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        Patient? persistedPatient = null;
        _patientRepositoryMock
            .Setup(repository => repository.AddAsync(It.IsAny<Patient>(), It.IsAny<CancellationToken>()))
            .Callback<Patient, CancellationToken>((patient, _) => persistedPatient = patient)
            .Returns(Task.CompletedTask);

        // When
        var response = await _sut.RegisterPatientAsync(request, Guid.NewGuid(), Role.Reception, CancellationToken.None);

        // Then
        Assert.Null(persistedPatient!.Phone);
        Assert.Null(response.Phone);
    }

    [Fact]
    public async Task Given_PageAndPageSizeWithinRange_When_ListPatientsAsync_Then_ReturnsRequestedPageWithTotals()
    {
        // Given
        var patients = new List<Patient>
        {
            new(Guid.NewGuid(), "Ana García", "11111111", DateOnly.FromDateTime(DateTime.UtcNow.AddYears(-30)), null, Guid.NewGuid(), DateTimeOffset.UtcNow),
            new(Guid.NewGuid(), "Luis Pérez", "22222222", DateOnly.FromDateTime(DateTime.UtcNow.AddYears(-40)), "123456789", Guid.NewGuid(), DateTimeOffset.UtcNow)
        };
        _patientRepositoryMock
            .Setup(repository => repository.ListAsync(It.IsAny<PatientListFilter>(), 2, 10, It.IsAny<CancellationToken>()))
            .ReturnsAsync(patients);
        _patientRepositoryMock
            .Setup(repository => repository.CountAsync(It.IsAny<PatientListFilter>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(12);

        // When
        var response = await _sut.ListPatientsAsync(null, 2, 10, CancellationToken.None);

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
    public async Task Given_PageBelowOne_When_ListPatientsAsync_Then_ClampsToPageOne(int requestedPage, int expectedPage)
    {
        // Given
        _patientRepositoryMock
            .Setup(repository => repository.ListAsync(It.IsAny<PatientListFilter>(), expectedPage, It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        _patientRepositoryMock
            .Setup(repository => repository.CountAsync(It.IsAny<PatientListFilter>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(0);

        // When
        var response = await _sut.ListPatientsAsync(null, requestedPage, 20, CancellationToken.None);

        // Then
        Assert.Equal(expectedPage, response.Page);
    }

    [Theory]
    [InlineData(0, 1)]
    [InlineData(1000, 100)]
    public async Task Given_PageSizeOutsideAllowedRange_When_ListPatientsAsync_Then_ClampsToAllowedRange(
        int requestedPageSize, int expectedPageSize)
    {
        // Given
        _patientRepositoryMock
            .Setup(repository => repository.ListAsync(It.IsAny<PatientListFilter>(), It.IsAny<int>(), expectedPageSize, It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        _patientRepositoryMock
            .Setup(repository => repository.CountAsync(It.IsAny<PatientListFilter>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(0);

        // When
        var response = await _sut.ListPatientsAsync(null, 1, requestedPageSize, CancellationToken.None);

        // Then
        Assert.Equal(expectedPageSize, response.PageSize);
    }

    [Fact]
    public async Task Given_SearchWithSurroundingWhitespace_When_ListPatientsAsync_Then_FiltersListAndCountByTheTrimmedTerm()
    {
        // Given
        _patientRepositoryMock
            .Setup(repository => repository.ListAsync(new PatientListFilter("garcía"), 1, 20, It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        _patientRepositoryMock
            .Setup(repository => repository.CountAsync(new PatientListFilter("garcía"), It.IsAny<CancellationToken>()))
            .ReturnsAsync(0);

        // When
        await _sut.ListPatientsAsync("  garcía ", 1, 20, CancellationToken.None);

        // Then
        _patientRepositoryMock.VerifyAll();
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public async Task Given_NoOrBlankSearch_When_ListPatientsAsync_Then_ListsWithoutAnySearchFilter(string? search)
    {
        // Given
        _patientRepositoryMock
            .Setup(repository => repository.ListAsync(new PatientListFilter(null), 1, 20, It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        _patientRepositoryMock
            .Setup(repository => repository.CountAsync(new PatientListFilter(null), It.IsAny<CancellationToken>()))
            .ReturnsAsync(0);

        // When
        await _sut.ListPatientsAsync(search, 1, 20, CancellationToken.None);

        // Then
        _patientRepositoryMock.VerifyAll();
    }

    [Fact]
    public async Task Given_ExistingPatient_When_GetPatientAsync_Then_ReturnsItsIdentification()
    {
        // Given
        var patient = new Patient(Guid.NewGuid(), "Ana García", "11111111", new DateOnly(1990, 1, 1), "123456789", Guid.NewGuid(), DateTimeOffset.UtcNow);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patient.Id, It.IsAny<CancellationToken>())).ReturnsAsync(patient);

        // When
        var response = await _sut.GetPatientAsync(patient.Id, CancellationToken.None);

        // Then
        Assert.Equal(new PatientResponse(patient.Id, patient.FullName, patient.DocumentId, patient.DateOfBirth, patient.Phone), response);
    }

    [Fact]
    public async Task Given_NoPatientWithThatId_When_GetPatientAsync_Then_ThrowsPatientNotFoundException()
    {
        // Given
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>())).ReturnsAsync((Patient?)null);

        // When
        var act = () => _sut.GetPatientAsync(Guid.NewGuid(), CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientNotFoundException>(act);
    }
}
