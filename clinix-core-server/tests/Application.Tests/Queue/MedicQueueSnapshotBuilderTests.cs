using ClinixCore.Application.Queue;
using ClinixCore.Domain;
using ClinixCore.Domain.Appointments;
using ClinixCore.Domain.Patients;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Application.Tests.Queue;

public sealed class MedicQueueSnapshotBuilderTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 2, 10, 0, 0, TimeSpan.Zero);
    private static readonly DateOnly Today = DateOnly.FromDateTime(Now.UtcDateTime);

    private readonly Mock<IAppointmentRepository> _appointmentRepositoryMock = new();
    private readonly Mock<IPatientRepository> _patientRepositoryMock = new();
    private readonly MedicQueueSnapshotBuilder _sut;

    public MedicQueueSnapshotBuilderTests()
    {
        _sut = new MedicQueueSnapshotBuilder(_appointmentRepositoryMock.Object, _patientRepositoryMock.Object, new FakeTimeProvider());
    }

    /// <summary>
    /// A minimal, deterministic <see cref="TimeProvider"/> stand-in - this suite only ever needs
    /// <see cref="GetUtcNow"/>, never the timer-related members a full mocking framework would
    /// otherwise force overriding too.
    /// </summary>
    private sealed class FakeTimeProvider : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => Now;
    }

    private static Patient RegisteredPatient(string fullName) =>
        new(Guid.NewGuid(), fullName, Guid.NewGuid().ToString(), new DateOnly(1990, 1, 1), phone: null, Guid.NewGuid(), DateTimeOffset.UtcNow);

    private static Appointment TodaysAppointment(Guid medicId, Guid patientId, string startTime, AppointmentStatus status) =>
        new(Guid.NewGuid(), patientId, medicId, Guid.NewGuid(), Today, TimeOnly.Parse(startTime), TimeOnly.Parse(startTime).AddMinutes(30), status, Guid.NewGuid(), DateTimeOffset.UtcNow);

    [Fact]
    public async Task Given_MedicAttendingOneAndWithTwoWaiting_When_BuildAsync_Then_ReturnsCurrentPatientAndWaitingQueueInRepositoryTurnoOrderWithNames()
    {
        // Given
        var medic = new User(Guid.NewGuid(), "Mia", "Medic", "medic@example.com", "hash", Role.Medic, createdBy: null, consultingRoomNumber: 4);
        var attendedPatient = RegisteredPatient("Ana García");
        var firstWaitingPatient = RegisteredPatient("Bruno Díaz");
        var secondWaitingPatient = RegisteredPatient("Carla Pérez");
        var inProgress = TodaysAppointment(medic.Id, attendedPatient.Id, "09:00", AppointmentStatus.InProgress);
        var firstWaiting = TodaysAppointment(medic.Id, firstWaitingPatient.Id, "09:30", AppointmentStatus.Scheduled);
        var secondWaiting = TodaysAppointment(medic.Id, secondWaitingPatient.Id, "10:00", AppointmentStatus.Scheduled);
        _appointmentRepositoryMock
            .Setup(repository => repository.FindInProgressByMedicAsync(medic.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(inProgress);
        _appointmentRepositoryMock
            .Setup(repository => repository.ListScheduledForTodayByMedicAsync(medic.Id, Today, It.IsAny<CancellationToken>()))
            .ReturnsAsync([firstWaiting, secondWaiting]);
        _patientRepositoryMock
            .Setup(repository => repository.FindByIdsAsync(It.IsAny<IReadOnlyList<Guid>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([secondWaitingPatient, attendedPatient, firstWaitingPatient]);

        // When
        var medicQueues = await _sut.BuildAsync([medic], CancellationToken.None);

        // Then
        var medicQueue = Assert.Single(medicQueues);
        Assert.Equal(medic.Id, medicQueue.MedicId);
        Assert.Equal(4, medicQueue.ConsultingRoomNumber);
        Assert.Equal(new CurrentPatientResponse(inProgress.Id, attendedPatient.Id, "Ana García"), medicQueue.CurrentPatient);
        Assert.Equal(
            [
                new WaitingPatientResponse(firstWaiting.Id, firstWaitingPatient.Id, "Bruno Díaz", TimeOnly.Parse("09:30")),
                new WaitingPatientResponse(secondWaiting.Id, secondWaitingPatient.Id, "Carla Pérez", TimeOnly.Parse("10:00")),
            ],
            medicQueue.WaitingQueue);
    }

    [Fact]
    public async Task Given_MedicWithoutConsultingRoomNumberAndNothingToday_When_BuildAsync_Then_ReturnsAnEmptyQueueWithANullRoomNumber()
    {
        // Given
        var medic = new User(Guid.NewGuid(), "Mia", "Medic", "medic@example.com", "hash", Role.Medic, createdBy: null);
        _appointmentRepositoryMock
            .Setup(repository => repository.FindInProgressByMedicAsync(medic.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync((Appointment?)null);
        _appointmentRepositoryMock
            .Setup(repository => repository.ListScheduledForTodayByMedicAsync(medic.Id, Today, It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        _patientRepositoryMock
            .Setup(repository => repository.FindByIdsAsync(It.IsAny<IReadOnlyList<Guid>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);

        // When
        var medicQueues = await _sut.BuildAsync([medic], CancellationToken.None);

        // Then
        var medicQueue = Assert.Single(medicQueues);
        Assert.Null(medicQueue.ConsultingRoomNumber);
        Assert.Null(medicQueue.CurrentPatient);
        Assert.Empty(medicQueue.WaitingQueue);
    }
}
