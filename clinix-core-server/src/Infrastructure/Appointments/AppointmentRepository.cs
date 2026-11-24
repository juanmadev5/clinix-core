using ClinixCore.Domain.Appointments;
using ClinixCore.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace ClinixCore.Infrastructure.Appointments;

public sealed class AppointmentRepository(ClinixCoreDbContext dbContext) : IAppointmentRepository
{
    public async Task AddAsync(Appointment appointment, CancellationToken cancellationToken)
    {
        await dbContext.Appointments.AddAsync(appointment, cancellationToken);

        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (IsUniqueActiveSlotViolation(exception))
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
                && appointment.Status == AppointmentStatus.Scheduled)
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<Appointment>> ListAsync(AppointmentListFilter filter, int page, int pageSize, CancellationToken cancellationToken) =>
        await ApplyFilter(dbContext.Appointments, filter)
            .OrderByDescending(appointment => appointment.CreatedAt)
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
        catch (DbUpdateException exception) when (IsUniqueActiveSlotViolation(exception))
        {
            throw new AppointmentSlotUnavailableException();
        }
    }

    private static IQueryable<Appointment> ApplyFilter(IQueryable<Appointment> appointments, AppointmentListFilter filter)
    {
        if (filter.MedicId is { } medicId)
        {
            appointments = appointments.Where(appointment => appointment.MedicId == medicId);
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

    private static bool IsUniqueActiveSlotViolation(DbUpdateException exception) =>
        exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation };
}
