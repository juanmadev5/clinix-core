using ClinixCore.Domain;
using ClinixCore.Domain.Appointments;
using ClinixCore.Domain.Patients;
using ClinixCore.Domain.Specialties;
using ClinixCore.Domain.Users;
using ClinixCore.Infrastructure.Appointments;
using ClinixCore.Infrastructure.Patients;
using ClinixCore.Infrastructure.Persistence;
using ClinixCore.Infrastructure.Persistence.Migrations;
using ClinixCore.Infrastructure.Specialties;
using ClinixCore.Infrastructure.Users;
using Microsoft.EntityFrameworkCore;
using Testcontainers.PostgreSql;

namespace ClinixCore.Infrastructure.Tests.Appointments;

/// <summary>
/// Exercises <see cref="AppointmentRepository"/> against a real, ephemeral Postgres container -
/// in particular the two partial unique indexes (one covering every non-cancelled status for a
/// médico/date/start-time slot, one capping a médico to a single in-progress appointment) and the
/// strict start-time ordering the queue's call-next pick relies on, none of which reproduce against
/// any in-memory substitute.
/// </summary>
public sealed class AppointmentRepositoryTests : IAsyncLifetime
{
    // Matches the postgres:16-alpine image this project's real shared dev Postgres runs on - the
    // parameterless PostgreSqlBuilder() ctor is obsolete.
    private const string PostgresImage = "postgres:16-alpine";

    // Mirrors ClinixCore.Infrastructure.Persistence.SchemaNames.ClinixCore, which is internal to
    // Infrastructure.
    private const string ClinixCoreSchema = "clinixcore";

    private readonly PostgreSqlContainer _postgresContainer = new PostgreSqlBuilder(PostgresImage).Build();

    private string ConnectionString => $"{_postgresContainer.GetConnectionString()};Search Path={ClinixCoreSchema}";

    public async Task InitializeAsync()
    {
        await _postgresContainer.StartAsync();
        DatabaseMigrator.Migrate(ConnectionString);
    }

    public async Task DisposeAsync() => await _postgresContainer.DisposeAsync();

    [Fact]
    public async Task Given_AnActiveAppointmentAlreadyOccupiesASlot_When_AddAsyncRacesForTheExactSameSlot_Then_ThrowsAppointmentSlotUnavailableException()
    {
        // Given
        var (medic, specialty, patient) = await CreatePrerequisitesAsync();
        var date = NextMonday();
        var existingAppointment = NewAppointment(patient.Id, medic.Id, specialty.Id, date, "09:00", "09:30");
        await CreateAppointmentRepository().AddAsync(existingAppointment, CancellationToken.None);

        var racingAppointment = NewAppointment(patient.Id, medic.Id, specialty.Id, date, "09:00", "09:30");

        // When
        var act = () => CreateAppointmentRepository().AddAsync(racingAppointment, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<AppointmentSlotUnavailableException>(act);
    }

    [Fact]
    public async Task Given_TheOccupyingAppointmentWasCancelled_When_AddAsyncIsCalledForTheSameSlot_Then_Succeeds()
    {
        // Given - the partial unique index only covers active (Scheduled) rows, so a cancelled
        // appointment frees its slot for a new booking instead of permanently reserving it.
        var (medic, specialty, patient) = await CreatePrerequisitesAsync();
        var date = NextMonday();
        var cancelledAppointment = NewAppointment(patient.Id, medic.Id, specialty.Id, date, "09:00", "09:30", AppointmentStatus.Cancelled);
        await CreateAppointmentRepository().AddAsync(cancelledAppointment, CancellationToken.None);

        var newAppointment = NewAppointment(patient.Id, medic.Id, specialty.Id, date, "09:00", "09:30");

        // When
        await CreateAppointmentRepository().AddAsync(newAppointment, CancellationToken.None);

        // Then
        var storedAppointment = await CreateAppointmentRepository().FindByIdAsync(newAppointment.Id, CancellationToken.None);
        Assert.NotNull(storedAppointment);
        Assert.Equal(AppointmentStatus.Scheduled, storedAppointment!.Status);
    }

    [Fact]
    public async Task Given_OneActiveAndOneCancelledAppointmentOnTheSameDate_When_ListActiveByMedicAndDateAsync_Then_OnlyTheActiveOneIsReturned()
    {
        // Given
        var (medic, specialty, patient) = await CreatePrerequisitesAsync();
        var date = NextMonday();
        var activeAppointment = NewAppointment(patient.Id, medic.Id, specialty.Id, date, "09:00", "09:30");
        var cancelledAppointment = NewAppointment(patient.Id, medic.Id, specialty.Id, date, "10:00", "10:30", AppointmentStatus.Cancelled);
        await CreateAppointmentRepository().AddAsync(activeAppointment, CancellationToken.None);
        await CreateAppointmentRepository().AddAsync(cancelledAppointment, CancellationToken.None);

        // When
        var activeAppointments = await CreateAppointmentRepository().ListActiveByMedicAndDateAsync(medic.Id, date, CancellationToken.None);

        // Then
        Assert.Single(activeAppointments);
        Assert.Equal(activeAppointment.Id, activeAppointments[0].Id);
    }

    [Fact]
    public async Task Given_AnInProgressAppointment_When_ListActiveByMedicAndDateAsync_Then_ItIsStillReturnedAsActive()
    {
        // Given - once a slot has been called in (or completed), it must keep blocking a new
        // booking at the exact same médico/date/start-time, same as a merely Scheduled one does.
        var (medic, specialty, patient) = await CreatePrerequisitesAsync();
        var date = NextMonday();
        var inProgressAppointment = NewAppointment(patient.Id, medic.Id, specialty.Id, date, "09:00", "09:30", AppointmentStatus.InProgress);
        await CreateAppointmentRepository().AddAsync(inProgressAppointment, CancellationToken.None);

        // When
        var activeAppointments = await CreateAppointmentRepository().ListActiveByMedicAndDateAsync(medic.Id, date, CancellationToken.None);

        // Then
        Assert.Single(activeAppointments);
        Assert.Equal(inProgressAppointment.Id, activeAppointments[0].Id);
    }

    [Fact]
    public async Task Given_AnInProgressAppointmentAlreadyOccupiesASlot_When_AddAsyncRacesForTheExactSameSlot_Then_ThrowsAppointmentSlotUnavailableException()
    {
        // Given - the active-slot index covers every non-cancelled status, not just Scheduled.
        var (medic, specialty, patient) = await CreatePrerequisitesAsync();
        var date = NextMonday();
        var existingAppointment = NewAppointment(patient.Id, medic.Id, specialty.Id, date, "09:00", "09:30", AppointmentStatus.InProgress);
        await CreateAppointmentRepository().AddAsync(existingAppointment, CancellationToken.None);

        var racingAppointment = NewAppointment(patient.Id, medic.Id, specialty.Id, date, "09:00", "09:30");

        // When
        var act = () => CreateAppointmentRepository().AddAsync(racingAppointment, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<AppointmentSlotUnavailableException>(act);
    }

    [Fact]
    public async Task Given_AMedicAlreadyHasAnInProgressAppointment_When_AnotherAppointmentIsUpdatedToInProgressForTheSameMedic_Then_ThrowsMedicAlreadyAttendingException()
    {
        // Given - defense-in-depth against two concurrent call-next requests for the same médico
        // racing past the application-level check.
        var (medic, specialty, patient) = await CreatePrerequisitesAsync();
        var date = NextMonday();
        var firstAppointment = NewAppointment(patient.Id, medic.Id, specialty.Id, date, "09:00", "09:30", AppointmentStatus.InProgress);
        var secondAppointment = NewAppointment(patient.Id, medic.Id, specialty.Id, date, "10:00", "10:30");
        await CreateAppointmentRepository().AddAsync(firstAppointment, CancellationToken.None);
        await CreateAppointmentRepository().AddAsync(secondAppointment, CancellationToken.None);

        await using var dbContext = CreateDbContext();
        var repository = new AppointmentRepository(dbContext);
        var trackedSecondAppointment = await repository.FindByIdAsync(secondAppointment.Id, CancellationToken.None);
        trackedSecondAppointment!.StartConsultation();

        // When
        var act = () => repository.UpdateAsync(trackedSecondAppointment, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<MedicAlreadyAttendingException>(act);
    }

    [Fact]
    public async Task Given_ScheduledAppointmentsInsertedOutOfOrder_When_ListScheduledForTodayByMedicAsync_Then_ReturnsThemOrderedByStartTime()
    {
        // Given - the waiting-room queue's call-next pick must follow strict turno order, never
        // insertion order.
        var (medic, specialty, patient) = await CreatePrerequisitesAsync();
        var date = NextMonday();
        var lateAppointment = NewAppointment(patient.Id, medic.Id, specialty.Id, date, "11:00", "11:30");
        var earlyAppointment = NewAppointment(patient.Id, medic.Id, specialty.Id, date, "09:00", "09:30");
        var midAppointment = NewAppointment(patient.Id, medic.Id, specialty.Id, date, "10:00", "10:30");
        await CreateAppointmentRepository().AddAsync(lateAppointment, CancellationToken.None);
        await CreateAppointmentRepository().AddAsync(earlyAppointment, CancellationToken.None);
        await CreateAppointmentRepository().AddAsync(midAppointment, CancellationToken.None);

        // When
        var waitingAppointments = await CreateAppointmentRepository().ListScheduledForTodayByMedicAsync(medic.Id, date, CancellationToken.None);

        // Then
        Assert.Equal([earlyAppointment.Id, midAppointment.Id, lateAppointment.Id], waitingAppointments.Select(appointment => appointment.Id));
    }

    [Fact]
    public async Task Given_AnExistingAppointment_When_ItsStatusIsUpdatedToCancelledThroughTheSameUnitOfWork_Then_TheChangeIsPersisted()
    {
        // Given
        var (medic, specialty, patient) = await CreatePrerequisitesAsync();
        var date = NextMonday();
        var appointment = NewAppointment(patient.Id, medic.Id, specialty.Id, date, "09:00", "09:30");
        await CreateAppointmentRepository().AddAsync(appointment, CancellationToken.None);

        // When - FindByIdAsync and UpdateAsync share the same DbContext instance, the same unit of
        // work an actual request would use.
        await using var dbContext = CreateDbContext();
        var repository = new AppointmentRepository(dbContext);
        var trackedAppointment = await repository.FindByIdAsync(appointment.Id, CancellationToken.None);
        trackedAppointment!.Cancel();
        await repository.UpdateAsync(trackedAppointment, CancellationToken.None);

        // Then
        var storedAppointment = await CreateAppointmentRepository().FindByIdAsync(appointment.Id, CancellationToken.None);
        Assert.Equal(AppointmentStatus.Cancelled, storedAppointment!.Status);
    }

    [Fact]
    public async Task Given_AppointmentsBookedOutOfAgendaOrder_When_ListAsyncWithEarliestScheduledFirst_Then_ReturnsThemByDateThenStartTime()
    {
        // Given
        var (medic, specialty, patient) = await CreatePrerequisitesAsync();
        var firstDay = NextMonday();
        var secondDay = firstDay.AddDays(1);
        var secondDayEarly = NewAppointment(patient.Id, medic.Id, specialty.Id, secondDay, "08:00", "08:30");
        var firstDayLate = NewAppointment(patient.Id, medic.Id, specialty.Id, firstDay, "11:00", "11:30");
        var firstDayEarly = NewAppointment(patient.Id, medic.Id, specialty.Id, firstDay, "09:00", "09:30");
        await CreateAppointmentRepository().AddAsync(secondDayEarly, CancellationToken.None);
        await CreateAppointmentRepository().AddAsync(firstDayLate, CancellationToken.None);
        await CreateAppointmentRepository().AddAsync(firstDayEarly, CancellationToken.None);
        var filter = new AppointmentListFilter(medic.Id, PatientId: null, Status: null, firstDay, secondDay, AppointmentListOrder.EarliestScheduledFirst);

        // When
        var listedAppointments = await CreateAppointmentRepository().ListAsync(filter, page: 1, pageSize: 20, CancellationToken.None);

        // Then
        Assert.Equal([firstDayEarly.Id, firstDayLate.Id, secondDayEarly.Id], listedAppointments.Select(appointment => appointment.Id));
    }

    [Fact]
    public async Task Given_AppointmentsForTwoPatientsInSeveralStatuses_When_ListAndCountWithPatientAndStatusFilters_Then_OnlyTheMatchingOnesAreReturnedAndCounted()
    {
        // Given
        var (medic, specialty, patient) = await CreatePrerequisitesAsync();
        var otherPatient = new Patient(Guid.NewGuid(), "John Roe", "DOC-002", new DateOnly(1985, 5, 5), phone: null, medic.Id, DateTimeOffset.UtcNow);
        await new PatientRepository(CreateDbContext()).AddAsync(otherPatient, CancellationToken.None);
        var date = NextMonday();
        var matchingAppointment = NewAppointment(patient.Id, medic.Id, specialty.Id, date, "09:00", "09:30");
        var samePatientCancelled = NewAppointment(patient.Id, medic.Id, specialty.Id, date, "09:30", "10:00", AppointmentStatus.Cancelled);
        var otherPatientScheduled = NewAppointment(otherPatient.Id, medic.Id, specialty.Id, date, "10:00", "10:30");
        await CreateAppointmentRepository().AddAsync(matchingAppointment, CancellationToken.None);
        await CreateAppointmentRepository().AddAsync(samePatientCancelled, CancellationToken.None);
        await CreateAppointmentRepository().AddAsync(otherPatientScheduled, CancellationToken.None);
        var filter = new AppointmentListFilter(
            MedicId: null, patient.Id, AppointmentStatus.Scheduled, From: null, To: null, AppointmentListOrder.MostRecentlyCreatedFirst);

        // When
        var listedAppointments = await CreateAppointmentRepository().ListAsync(filter, page: 1, pageSize: 20, CancellationToken.None);
        var matchingCount = await CreateAppointmentRepository().CountAsync(filter, CancellationToken.None);

        // Then
        var listedAppointment = Assert.Single(listedAppointments);
        Assert.Equal(matchingAppointment.Id, listedAppointment.Id);
        Assert.Equal(1, matchingCount);
    }

    // createdBy must reference an existing user row (the medic_id/created_by columns both have a
    // foreign key to users) - the médico created via CreatePrerequisitesAsync stands in for
    // whichever account actually created the appointment, which isn't what this suite is testing.
    private static Appointment NewAppointment(
        Guid patientId,
        Guid medicId,
        Guid specialtyId,
        DateOnly date,
        string startTime,
        string endTime,
        AppointmentStatus status = AppointmentStatus.Scheduled) =>
        new(Guid.NewGuid(), patientId, medicId, specialtyId, date, TimeOnly.Parse(startTime), TimeOnly.Parse(endTime), status, medicId, DateTimeOffset.UtcNow);

    private static DateOnly NextMonday()
    {
        var candidate = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(1);
        while (candidate.DayOfWeek != DayOfWeek.Monday)
        {
            candidate = candidate.AddDays(1);
        }

        return candidate;
    }

    private async Task<(User Medic, Specialty Specialty, Patient Patient)> CreatePrerequisitesAsync()
    {
        var medic = new User(Guid.NewGuid(), "Mary", "Medic", "medic@example.com", "hash", Role.Medic, createdBy: null);
        await new UserRepository(CreateDbContext()).AddAsync(medic, CancellationToken.None);

        var specialty = new Specialty(Guid.NewGuid(), "Cardiología", medic.Id, DateTimeOffset.UtcNow);
        await new SpecialtyRepository(CreateDbContext()).AddAsync(specialty, CancellationToken.None);

        var patient = new Patient(Guid.NewGuid(), "Jane Doe", "DOC-001", new DateOnly(1990, 1, 1), phone: null, medic.Id, DateTimeOffset.UtcNow);
        await new PatientRepository(CreateDbContext()).AddAsync(patient, CancellationToken.None);

        return (medic, specialty, patient);
    }

    private AppointmentRepository CreateAppointmentRepository() => new(CreateDbContext());

    private ClinixCoreDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<ClinixCoreDbContext>()
            .UseNpgsql(ConnectionString)
            .Options;

        return new ClinixCoreDbContext(options);
    }
}
