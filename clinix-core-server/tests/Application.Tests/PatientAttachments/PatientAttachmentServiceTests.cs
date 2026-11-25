using ClinixCore.Application.PatientAttachments;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.PatientAccess;
using ClinixCore.Domain.PatientAttachments;
using ClinixCore.Domain.Patients;
using FluentValidation;
using Moq;

namespace ClinixCore.Application.Tests.PatientAttachments;

public sealed class PatientAttachmentServiceTests
{
    // A genuine "%PDF-1.4" header - used wherever a test needs an upload whose bytes actually
    // match its declared "application/pdf" content type, now that the service checks for that.
    private static readonly byte[] ValidPdfBytes = [0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34];

    // A PNG's own signature - used to simulate a mislabeled upload declared as "application/pdf".
    private static readonly byte[] PngSignatureBytes = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

    private readonly Mock<IPatientAttachmentRepository> _patientAttachmentRepositoryMock = new();
    private readonly Mock<IPatientRepository> _patientRepositoryMock = new();
    private readonly Mock<IPatientAccessGuard> _patientAccessGuardMock = new();
    private readonly Mock<IAttachmentStorage> _attachmentStorageMock = new();
    private readonly Mock<IAuditLogger> _auditLoggerMock = new();
    private readonly PatientAttachmentService _sut;

    public PatientAttachmentServiceTests()
    {
        _sut = new PatientAttachmentService(
            _patientAttachmentRepositoryMock.Object,
            _patientRepositoryMock.Object,
            _patientAccessGuardMock.Object,
            _attachmentStorageMock.Object,
            _auditLoggerMock.Object);
    }

    private static Patient ExistingPatient(Guid id) =>
        new(id, "Ana García", "AB-12345", new DateOnly(1990, 1, 1), phone: null, Guid.NewGuid(), DateTimeOffset.UtcNow);

    private static PatientAttachment ExistingAttachment(Guid id, Guid patientId) =>
        new(id, patientId, Guid.NewGuid(), "lab-result.pdf", "application/pdf", 1024, "patients/p/a/lab-result.pdf", DateTimeOffset.UtcNow);

    private void SetUpAccessGranted(Guid patientId, Guid actingUserId, Role actingUserRole) =>
        _patientAccessGuardMock
            .Setup(guard => guard.HasAccessAsync(actingUserId, actingUserRole, patientId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

    [Theory]
    [InlineData(Role.SysAdmin)]
    [InlineData(Role.Admin)]
    [InlineData(Role.Reception)]
    [InlineData(Role.Display)]
    public async Task Given_PatientAccessGuardDeniesAccess_When_UploadAttachmentAsync_Then_ThrowsPatientAccessDeniedExceptionWithoutUploadingOrResolvingThePatient(Role actingUserRole)
    {
        // Given - the guard's own role/mode/grant matrix is already covered by its own tests; this
        // only confirms the service delegates to it and rejects on a denied result before touching
        // storage or the patient repository.
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        _patientAccessGuardMock
            .Setup(guard => guard.HasAccessAsync(actingUserId, actingUserRole, patientId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);
        var request = new UploadPatientAttachmentRequest("lab-result.pdf", "application/pdf", 1024);
        using var content = new MemoryStream();

        // When
        var act = () => _sut.UploadAttachmentAsync(patientId, request, content, actingUserId, actingUserRole, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientAccessDeniedException>(act);
        _patientRepositoryMock.Verify(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
        _attachmentStorageMock.Verify(
            storage => storage.UploadAsync(It.IsAny<Guid>(), It.IsAny<Guid>(), It.IsAny<string>(), It.IsAny<Stream>(), It.IsAny<string>(), It.IsAny<CancellationToken>()),
            Times.Never);
        _patientAttachmentRepositoryMock.Verify(repository => repository.AddAsync(It.IsAny<PatientAttachment>(), It.IsAny<CancellationToken>()), Times.Never);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_AccessGrantedButPatientDoesNotExist_When_UploadAttachmentAsync_Then_ThrowsPatientNotFoundExceptionWithoutUploading()
    {
        // Given
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync((Patient?)null);
        var request = new UploadPatientAttachmentRequest("lab-result.pdf", "application/pdf", 1024);
        using var content = new MemoryStream();

        // When
        var act = () => _sut.UploadAttachmentAsync(patientId, request, content, actingUserId, Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientNotFoundException>(act);
        _attachmentStorageMock.Verify(
            storage => storage.UploadAsync(It.IsAny<Guid>(), It.IsAny<Guid>(), It.IsAny<string>(), It.IsAny<Stream>(), It.IsAny<string>(), It.IsAny<CancellationToken>()),
            Times.Never);
        _patientAttachmentRepositoryMock.Verify(repository => repository.AddAsync(It.IsAny<PatientAttachment>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_AccessGrantedAndPatientExists_When_UploadAttachmentAsync_Then_UploadsASanitizedFileNamePersistsAndReturnsTheAttachment()
    {
        // Given
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Special);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _attachmentStorageMock
            .Setup(storage => storage.UploadAsync(patientId, It.IsAny<Guid>(), "report.pdf", It.IsAny<Stream>(), "application/pdf", It.IsAny<CancellationToken>()))
            .ReturnsAsync("patients/p/a/report.pdf");
        var request = new UploadPatientAttachmentRequest("../../report.pdf", "application/pdf", 2048);
        using var content = new MemoryStream(ValidPdfBytes);

        // When
        var response = await _sut.UploadAttachmentAsync(patientId, request, content, actingUserId, Role.Special, CancellationToken.None);

        // Then - the raw, traversal-shaped file name never reaches storage or the persisted
        // metadata; only the sanitized form does.
        Assert.Equal(patientId, response.PatientId);
        Assert.Equal(actingUserId, response.AuthorId);
        Assert.Equal("report.pdf", response.FileName);
        Assert.Equal("application/pdf", response.ContentType);
        Assert.Equal(2048, response.FileSizeBytes);
        _patientAttachmentRepositoryMock.Verify(
            repository => repository.AddAsync(
                It.Is<PatientAttachment>(attachment => attachment.PatientId == patientId && attachment.AuthorId == actingUserId && attachment.FileName == "report.pdf"),
                It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task Given_AttachmentUploaded_When_UploadAttachmentAsync_Then_AuditsWithoutEverIncludingTheFileNameContentTypeOrSize()
    {
        // Given - FileName/ContentType/FileSizeBytes are deliberately never attached to the audit
        // event: FileName specifically can carry clinically sensitive information a client chose
        // to embed in it (e.g. a patient's own name), the same treatment every other clinical-data
        // field in this project already gets. AuditEvent's own fixed shape (Guid/Role/short string
        // identifiers only) already makes attaching any of them structurally impossible either way,
        // so asserting the exact expected fields below is enough to prove it never happens.
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _attachmentStorageMock
            .Setup(storage => storage.UploadAsync(It.IsAny<Guid>(), It.IsAny<Guid>(), It.IsAny<string>(), It.IsAny<Stream>(), It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync("patients/p/a/sensitive-patient-name-biopsy.pdf");
        var request = new UploadPatientAttachmentRequest("sensitive-patient-name-biopsy.pdf", "application/pdf", 1024);
        using var content = new MemoryStream(ValidPdfBytes);

        // When
        var response = await _sut.UploadAttachmentAsync(patientId, request, content, actingUserId, Role.Medic, CancellationToken.None);

        // Then
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.PatientAttachmentUploaded
                && auditEvent.ActorId == actingUserId
                && auditEvent.ActorRole == Role.Medic
                && auditEvent.TargetId == response.AttachmentId
                && auditEvent.TargetType == AuditTargetTypes.PatientAttachment)),
            Times.Once);
    }

    [Fact]
    public async Task Given_DeclaredContentTypeDoesNotMatchTheActualFileBytes_When_UploadAttachmentAsync_Then_ThrowsValidationExceptionWithoutUploadingOrPersisting()
    {
        // Given - declared as a PDF, but the actual bytes carry a PNG's own signature instead -
        // the mislabeled-upload attempt this check exists to catch.
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        var request = new UploadPatientAttachmentRequest("fake-report.pdf", "application/pdf", PngSignatureBytes.Length);
        using var content = new MemoryStream(PngSignatureBytes);

        // When
        var act = () => _sut.UploadAttachmentAsync(patientId, request, content, actingUserId, Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<ValidationException>(act);
        _attachmentStorageMock.Verify(
            storage => storage.UploadAsync(It.IsAny<Guid>(), It.IsAny<Guid>(), It.IsAny<string>(), It.IsAny<Stream>(), It.IsAny<string>(), It.IsAny<CancellationToken>()),
            Times.Never);
        _patientAttachmentRepositoryMock.Verify(repository => repository.AddAsync(It.IsAny<PatientAttachment>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_DeclaredContentTypeMatchesTheActualFileBytes_When_UploadAttachmentAsync_Then_Succeeds()
    {
        // Given
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _attachmentStorageMock
            .Setup(storage => storage.UploadAsync(patientId, It.IsAny<Guid>(), "report.pdf", It.IsAny<Stream>(), "application/pdf", It.IsAny<CancellationToken>()))
            .ReturnsAsync("patients/p/a/report.pdf");
        var request = new UploadPatientAttachmentRequest("report.pdf", "application/pdf", ValidPdfBytes.Length);
        using var content = new MemoryStream(ValidPdfBytes);

        // When
        var response = await _sut.UploadAttachmentAsync(patientId, request, content, actingUserId, Role.Medic, CancellationToken.None);

        // Then
        Assert.Equal("application/pdf", response.ContentType);
        _patientAttachmentRepositoryMock.Verify(repository => repository.AddAsync(It.IsAny<PatientAttachment>(), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Theory]
    [InlineData(Role.SysAdmin)]
    [InlineData(Role.Admin)]
    [InlineData(Role.Reception)]
    [InlineData(Role.Display)]
    public async Task Given_PatientAccessGuardDeniesAccess_When_ListAttachmentsAsync_Then_ThrowsPatientAccessDeniedExceptionWithoutResolvingThePatient(Role actingUserRole)
    {
        // Given
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        _patientAccessGuardMock
            .Setup(guard => guard.HasAccessAsync(actingUserId, actingUserRole, patientId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        // When
        var act = () => _sut.ListAttachmentsAsync(patientId, actingUserId, actingUserRole, 1, 20, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientAccessDeniedException>(act);
        _patientRepositoryMock.Verify(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_AccessGrantedButPatientDoesNotExist_When_ListAttachmentsAsync_Then_ThrowsPatientNotFoundException()
    {
        // Given
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync((Patient?)null);

        // When
        var act = () => _sut.ListAttachmentsAsync(patientId, actingUserId, Role.Medic, 1, 20, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientNotFoundException>(act);
    }

    [Theory]
    [InlineData(0, 1)]
    [InlineData(-5, 1)]
    public async Task Given_PageBelowOne_When_ListAttachmentsAsync_Then_ClampsToPageOne(int requestedPage, int expectedPage)
    {
        // Given
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _patientAttachmentRepositoryMock
            .Setup(repository => repository.ListByPatientAsync(patientId, expectedPage, It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        _patientAttachmentRepositoryMock.Setup(repository => repository.CountByPatientAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(0);

        // When
        var response = await _sut.ListAttachmentsAsync(patientId, actingUserId, Role.Medic, requestedPage, 20, CancellationToken.None);

        // Then
        Assert.Equal(expectedPage, response.Page);
    }

    [Theory]
    [InlineData(Role.SysAdmin)]
    [InlineData(Role.Admin)]
    [InlineData(Role.Reception)]
    [InlineData(Role.Display)]
    public async Task Given_PatientAccessGuardDeniesAccess_When_GetDownloadUrlAsync_Then_ThrowsPatientAccessDeniedExceptionWithoutLookingUpTheAttachment(Role actingUserRole)
    {
        // Given
        var patientId = Guid.NewGuid();
        var attachmentId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        _patientAccessGuardMock
            .Setup(guard => guard.HasAccessAsync(actingUserId, actingUserRole, patientId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        // When
        var act = () => _sut.GetDownloadUrlAsync(patientId, attachmentId, actingUserId, actingUserRole, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientAccessDeniedException>(act);
        _patientAttachmentRepositoryMock.Verify(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
        _attachmentStorageMock.Verify(storage => storage.GetDownloadUrlAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_AttachmentDoesNotExist_When_GetDownloadUrlAsync_Then_ThrowsPatientAttachmentNotFoundException()
    {
        // Given
        var patientId = Guid.NewGuid();
        var attachmentId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientAttachmentRepositoryMock.Setup(repository => repository.FindByIdAsync(attachmentId, It.IsAny<CancellationToken>())).ReturnsAsync((PatientAttachment?)null);

        // When
        var act = () => _sut.GetDownloadUrlAsync(patientId, attachmentId, actingUserId, Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientAttachmentNotFoundException>(act);
        _attachmentStorageMock.Verify(storage => storage.GetDownloadUrlAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_AttachmentBelongsToADifferentPatient_When_GetDownloadUrlAsync_Then_ThrowsPatientAttachmentNotFoundException()
    {
        // Given - the attachmentId path belongs to a different patient than the patientId path;
        // treated identically to a nonexistent attachment so a caller can never distinguish the two.
        var patientId = Guid.NewGuid();
        var attachmentId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientAttachmentRepositoryMock
            .Setup(repository => repository.FindByIdAsync(attachmentId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingAttachment(attachmentId, Guid.NewGuid()));

        // When
        var act = () => _sut.GetDownloadUrlAsync(patientId, attachmentId, actingUserId, Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientAttachmentNotFoundException>(act);
    }

    [Fact]
    public async Task Given_AttachmentExists_When_GetDownloadUrlAsync_Then_ReturnsTheStorageProvidedUrlWithTheSharedExpiry()
    {
        // Given
        var patientId = Guid.NewGuid();
        var attachmentId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Special);
        var existingAttachment = ExistingAttachment(attachmentId, patientId);
        _patientAttachmentRepositoryMock.Setup(repository => repository.FindByIdAsync(attachmentId, It.IsAny<CancellationToken>())).ReturnsAsync(existingAttachment);
        var expectedUrl = new Uri("https://clinixcore-attachments-219733829325.s3.amazonaws.com/patients/p/a/lab-result.pdf?signed=1");
        _attachmentStorageMock
            .Setup(storage => storage.GetDownloadUrlAsync(existingAttachment.StorageKey, It.IsAny<CancellationToken>()))
            .ReturnsAsync(expectedUrl);
        var beforeCall = DateTimeOffset.UtcNow;

        // When
        var response = await _sut.GetDownloadUrlAsync(patientId, attachmentId, actingUserId, Role.Special, CancellationToken.None);

        // Then
        Assert.Equal(expectedUrl, response.DownloadUrl);
        var expectedExpiresAt = beforeCall.AddMinutes(AttachmentStorageDefaults.DownloadUrlExpiryMinutes);
        Assert.True(Math.Abs((response.ExpiresAt - expectedExpiresAt).TotalSeconds) < 5);
    }
}
