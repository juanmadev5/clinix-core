using ClinixCore.Application.Appointments;
using ClinixCore.Domain;
using ClinixCore.Domain.Appointments;
using ClinixCore.Domain.Patients;
using ClinixCore.Domain.Specialties;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Application.Tests.Appointments;

public sealed class AppointmentResponseBuilderTests
{
    private readonly Mock<IPatientRepository> _patientRepositoryMock = new();
    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly Mock<ISpecialtyRepository> _specialtyRepositoryMock = new();
    private readonly AppointmentResponseBuilder _sut;

    public AppointmentResponseBuilderTests()
    {
        _sut = new AppointmentResponseBuilder(_patientRepositoryMock.Object, _userRepositoryMock.Object, _specialtyRepositoryMock.Object);
    }

    private static Patient RegisteredPatient(string fullName) =>
        new(Guid.NewGuid(), fullName, Guid.NewGuid().ToString(), new DateOnly(1990, 1, 1), phone: null, Guid.NewGuid(), DateTimeOffset.UtcNow);

    private static User Medic(string firstName, string lastName) =>
        new(Guid.NewGuid(), firstName, lastName, $"{firstName.ToLowerInvariant()}@example.com", "hash", Role.Medic, createdBy: null);

    private static Specialty RegisteredSpecialty(string name) => new(Guid.NewGuid(), name, Guid.NewGuid(), DateTimeOffset.UtcNow);

    private static Appointment BookedAppointment(Patient patient, User medic, Specialty specialty, string startTime) =>
        new(
            Guid.NewGuid(), patient.Id, medic.Id, specialty.Id, new DateOnly(2026, 12, 7), TimeOnly.Parse(startTime),
            TimeOnly.Parse(startTime).AddMinutes(30), AppointmentStatus.Scheduled, Guid.NewGuid(), DateTimeOffset.UtcNow);

    [Fact]
    public async Task Given_AppointmentsSharingSomePatientsMedicsAndSpecialties_When_BuildAsync_Then_ResolvesEveryNameInInputOrderWithOneBatchedLookupPerKind()
    {
        // Given
        var ana = RegisteredPatient("Ana García");
        var bruno = RegisteredPatient("Bruno Díaz");
        var mark = Medic("Mark", "Medic");
        var mia = Medic("Mia", "Doctor");
        var cardiology = RegisteredSpecialty("Cardiología");
        var dermatology = RegisteredSpecialty("Dermatología");
        var firstAppointment = BookedAppointment(ana, mark, cardiology, "09:00");
        var secondAppointment = BookedAppointment(bruno, mia, dermatology, "09:30");
        var thirdAppointment = BookedAppointment(ana, mark, dermatology, "10:00");

        // Each repository returns its rows in a different order than the appointments reference
        // them, so the test proves names are matched by id rather than by position.
        _patientRepositoryMock
            .Setup(repository => repository.FindByIdsAsync(It.IsAny<IReadOnlyList<Guid>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([bruno, ana]);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdsAsync(It.IsAny<IReadOnlyList<Guid>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([mia, mark]);
        _specialtyRepositoryMock
            .Setup(repository => repository.FindByIdsAsync(It.IsAny<IReadOnlyList<Guid>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([dermatology, cardiology]);

        // When
        var responses = await _sut.BuildAsync([firstAppointment, secondAppointment, thirdAppointment], CancellationToken.None);

        // Then
        Assert.Equal(
            [
                new AppointmentResponse(
                    firstAppointment.Id, ana.Id, "Ana García", mark.Id, "Mark", "Medic", cardiology.Id, "Cardiología",
                    firstAppointment.Date, firstAppointment.StartTime, firstAppointment.EndTime, AppointmentStatus.Scheduled),
                new AppointmentResponse(
                    secondAppointment.Id, bruno.Id, "Bruno Díaz", mia.Id, "Mia", "Doctor", dermatology.Id, "Dermatología",
                    secondAppointment.Date, secondAppointment.StartTime, secondAppointment.EndTime, AppointmentStatus.Scheduled),
                new AppointmentResponse(
                    thirdAppointment.Id, ana.Id, "Ana García", mark.Id, "Mark", "Medic", dermatology.Id, "Dermatología",
                    thirdAppointment.Date, thirdAppointment.StartTime, thirdAppointment.EndTime, AppointmentStatus.Scheduled)
            ],
            responses);
        _patientRepositoryMock.Verify(
            repository => repository.FindByIdsAsync(It.Is<IReadOnlyList<Guid>>(ids => ids.Count == 2), It.IsAny<CancellationToken>()),
            Times.Once);
        _userRepositoryMock.Verify(
            repository => repository.FindByIdsAsync(It.Is<IReadOnlyList<Guid>>(ids => ids.Count == 2), It.IsAny<CancellationToken>()),
            Times.Once);
        _specialtyRepositoryMock.Verify(
            repository => repository.FindByIdsAsync(It.Is<IReadOnlyList<Guid>>(ids => ids.Count == 2), It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task Given_NoAppointments_When_BuildAsync_Then_ReturnsEmptyWithoutQueryingAnyRepository()
    {
        // Given
        IReadOnlyList<Appointment> noAppointments = [];

        // When
        var responses = await _sut.BuildAsync(noAppointments, CancellationToken.None);

        // Then
        Assert.Empty(responses);
        _patientRepositoryMock.VerifyNoOtherCalls();
        _userRepositoryMock.VerifyNoOtherCalls();
        _specialtyRepositoryMock.VerifyNoOtherCalls();
    }
}
