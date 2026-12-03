using ClinixCore.Domain.MedicCorridorAssignments;
using ClinixCore.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace ClinixCore.Infrastructure.MedicCorridorAssignments;

public sealed class MedicCorridorAssignmentRepository(ClinixCoreDbContext dbContext) : IMedicCorridorAssignmentRepository
{
    public async Task AssignAsync(MedicCorridorAssignment assignment, CancellationToken cancellationToken)
    {
        await using var transaction = await dbContext.Database.BeginTransactionAsync(cancellationToken);

        await dbContext.MedicCorridorAssignments
            .Where(existing => existing.MedicId == assignment.MedicId)
            .ExecuteDeleteAsync(cancellationToken);

        await dbContext.MedicCorridorAssignments.AddAsync(assignment, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);

        await transaction.CommitAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<MedicCorridorAssignment>> ListByCorridorAsync(
        Guid corridorId, int page, int pageSize, CancellationToken cancellationToken) =>
        await dbContext.MedicCorridorAssignments
            .Where(assignment => assignment.CorridorId == corridorId)
            .OrderByDescending(assignment => assignment.AssignedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

    public async Task<int> CountByCorridorAsync(Guid corridorId, CancellationToken cancellationToken) =>
        await dbContext.MedicCorridorAssignments.CountAsync(assignment => assignment.CorridorId == corridorId, cancellationToken);

    public async Task<MedicCorridorAssignment?> FindByMedicAsync(Guid medicId, CancellationToken cancellationToken) =>
        await dbContext.MedicCorridorAssignments.SingleOrDefaultAsync(assignment => assignment.MedicId == medicId, cancellationToken);

    public async Task<IReadOnlyList<MedicCorridorAssignment>> FindByMedicsAsync(IReadOnlyList<Guid> medicIds, CancellationToken cancellationToken) =>
        await dbContext.MedicCorridorAssignments
            .Where(assignment => medicIds.Contains(assignment.MedicId))
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<MedicCorridorAssignment>> ListAllByCorridorAsync(Guid corridorId, CancellationToken cancellationToken) =>
        await dbContext.MedicCorridorAssignments
            .Where(assignment => assignment.CorridorId == corridorId)
            .OrderByDescending(assignment => assignment.AssignedAt)
            .ToListAsync(cancellationToken);
}
