using ClinixCore.Domain.Appointments;
using ClinixCore.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace ClinixCore.Infrastructure.Appointments;

public sealed class AppointmentRepository(ClinixCoreDbContext dbContext) : IAppointmentRepository
{
    // Names of the two partial unique indexes created by
    // Infrastructure/db/migration/V006__create_appointments_table.sql and
    // V020__update_appointments_active_slot_index.sql - matched by name (not just SqlState) since
    // both can fire a unique violation on the same table but mean different things to the caller.
    private const string ActiveSlotIndexName = "appointments_medic_date_start_time_active_idx";
    private const string MedicInProgressIndexName = "appointments_medic_in_progress_active_idx";

    public async Task AddAsync(Appointment appointment, CancellationToken cancellationToken)
    {
        await dbContext.Appointments.AddAsync(appointment, cancellationToken);

        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (IsUniqueViolationOn(exception, ActiveSlotIndexName))
        {
            throw new AppointmentSlotUnavailableException();
        }
    }

    public async Task<Appointment?> FindByIdAsync(Guid id, CancellationToken cancellationToken) =>
        await dbContext.Appointments.SingleOrDefaultAsync(appointment => appointment.Id == id, cancellationToken);

    public async Task<IReadOnlyList<Appointment>> ListActiveByMedicAndDateAsync(Guid medicId, DateOnly date, CancellationToken cancellationToken) =>
        await dbContext.Appointments
            .Where(appointment => appointment.MedicId == medicId
                && appointment.Date == date
                && appointment.Status != AppointmentStatus.Cancelled)
            .ToListAsync(cancellationToken);

    public async Task<Appointment?> FindInProgressByMedicAsync(Guid medicId, CancellationToken cancellationToken) =>
        await dbContext.Appointments.SingleOrDefaultAsync(
            appointment => appointment.MedicId == medicId && appointment.Status == AppointmentStatus.InProgress,
            cancellationToken);

    public async Task<IReadOnlyList<Appointment>> ListScheduledForTodayByMedicAsync(Guid medicId, DateOnly date, CancellationToken cancellationToken) =>
        await dbContext.Appointments
            .Where(appointment => appointment.MedicId == medicId
                && appointment.Date == date
                && appointment.Status == AppointmentStatus.Scheduled)
            .OrderBy(appointment => appointment.StartTime)
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<Appointment>> ListAsync(AppointmentListFilter filter, int page, int pageSize, CancellationToken cancellationToken) =>
        await ApplyOrder(ApplyFilter(dbContext.Appointments, filter), filter.Order)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

    public async Task<int> CountAsync(AppointmentListFilter filter, CancellationToken cancellationToken) =>
        await ApplyFilter(dbContext.Appointments, filter).CountAsync(cancellationToken);

    /// <summary>
    /// Persists changes to <paramref name="appointment"/>. The entity is expected to already be
    /// tracked by this same <see cref="ClinixCoreDbContext"/> instance (fetched via
    /// <see cref="FindByIdAsync"/> within the same request's unit of work), so its mutated
    /// properties are picked up without an explicit attach.
    /// </summary>
    public async Task UpdateAsync(Appointment appointment, CancellationToken cancellationToken)
    {
        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (IsUniqueViolationOn(exception, ActiveSlotIndexName))
        {
            throw new AppointmentSlotUnavailableException();
        }
        catch (DbUpdateException exception) when (IsUniqueViolationOn(exception, MedicInProgressIndexName))
        {
            throw new MedicAlreadyAttendingException();
        }
    }

    private static IQueryable<Appointment> ApplyFilter(IQueryable<Appointment> appointments, AppointmentListFilter filter)
    {
        if (filter.MedicId is { } medicId)
        {
            appointments = appointments.Where(appointment => appointment.MedicId == medicId);
        }

        if (filter.PatientId is { } patientId)
        {
            appointments = appointments.Where(appointment => appointment.PatientId == patientId);
        }

        if (filter.Status is { } status)
        {
            appointments = appointments.Where(appointment => appointment.Status == status);
        }

        if (filter.From is { } from)
        {
            appointments = appointments.Where(appointment => appointment.Date >= from);
        }

        if (filter.To is { } to)
        {
            appointments = appointments.Where(appointment => appointment.Date <= to);
        }

        return appointments;
    }

    /// <summary>
    /// Id is the final tie-breaker in both orders so paging stays stable when several appointments
    /// share the same creation instant or the same date/start time (different médicos).
    /// </summary>
    private static IOrderedQueryable<Appointment> ApplyOrder(IQueryable<Appointment> appointments, AppointmentListOrder order)
    {
        if (order == AppointmentListOrder.EarliestScheduledFirst)
        {
            return appointments
                .OrderBy(appointment => appointment.Date)
                .ThenBy(appointment => appointment.StartTime)
                .ThenBy(appointment => appointment.Id);
        }

        return appointments
            .OrderByDescending(appointment => appointment.CreatedAt)
            .ThenBy(appointment => appointment.Id);
    }

    private static bool IsUniqueViolationOn(DbUpdateException exception, string constraintName) =>
        exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } postgresException
        && postgresException.ConstraintName == constraintName;
}
