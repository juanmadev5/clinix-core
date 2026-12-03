using ClinixCore.Application.Patients;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Patients;
using Moq;

namespace ClinixCore.Application.Tests.Patients;

public sealed class PatientLookupServiceTests
{
    private readonly Mock<IPatientRepository> _patientRepositoryMock = new();
    private readonly Mock<IAuditLogger> _auditLoggerMock = new();
    private readonly PatientLookupService _sut;

    public PatientLookupServiceTests()
    {
        _sut = new PatientLookupService(_patientRepositoryMock.Object, _auditLoggerMock.Object);
    }

    private static Patient RegisteredPatient(string documentId) =>
        new(Guid.NewGuid(), "Ana García", documentId, new DateOnly(1990, 1, 1), "+54 11 1234-5678", Guid.NewGuid(), DateTimeOffset.UtcNow);

    [Fact]
    public async Task Given_DocumentIdDifferingOnlyByCaseAndSurroundingWhitespace_When_LookUpByDocumentIdAsync_Then_QueriesByTheNormalizedDocumentId()
    {
        // Given
        var patient = RegisteredPatient("AB-12345");
        _patientRepositoryMock
            .Setup(repository => repository.FindByNormalizedDocumentIdAsync("ab-12345", It.IsAny<CancellationToken>()))
            .ReturnsAsync(patient);

        // When
        var response = await _sut.LookUpByDocumentIdAsync("  Ab-12345 ", Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        Assert.Equal(patient.Id, response.PatientId);
    }

    [Fact]
    public async Task Given_MatchingPatient_When_LookUpByDocumentIdAsync_Then_ReturnsOnlyIdAndFullNameAndAuditsThePatientAsTarget()
    {
        // Given
        var actingUserId = Guid.NewGuid();
        var patient = RegisteredPatient("AB-12345");
        _patientRepositoryMock
            .Setup(repository => repository.FindByNormalizedDocumentIdAsync("ab-12345", It.IsAny<CancellationToken>()))
            .ReturnsAsync(patient);

        // When
        var response = await _sut.LookUpByDocumentIdAsync("AB-12345", actingUserId, Role.Admin, CancellationToken.None);

        // Then
        Assert.Equal(new PatientLookupResponse(patient.Id, patient.FullName), response);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.PatientLookedUpByAdmin
                && auditEvent.ActorId == actingUserId
                && auditEvent.ActorRole == Role.Admin
                && auditEvent.TargetId == patient.Id
                && auditEvent.TargetType == AuditTargetTypes.Patient)),
            Times.Once);
    }

    [Fact]
    public async Task Given_NoPatientWithThatDocumentId_When_LookUpByDocumentIdAsync_Then_ThrowsPatientNotFoundExceptionAndAuditsTheMissWithoutAnyTarget()
    {
        // Given
        var actingUserId = Guid.NewGuid();
        _patientRepositoryMock
            .Setup(repository => repository.FindByNormalizedDocumentIdAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((Patient?)null);

        // When
        var act = () => _sut.LookUpByDocumentIdAsync("UNKNOWN-1", actingUserId, Role.Admin, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientNotFoundException>(act);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(new AuditEvent(AuditActions.PatientLookupMissedByAdmin, actingUserId, Role.Admin, null, null)),
            Times.Once);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent => auditEvent.Action == AuditActions.PatientLookedUpByAdmin)),
            Times.Never);
    }
}
