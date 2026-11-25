using ClinixCore.Domain.PatientAttachments;
using ClinixCore.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace ClinixCore.Infrastructure.PatientAttachments;

public sealed class PatientAttachmentRepository(ClinixCoreDbContext dbContext) : IPatientAttachmentRepository
{
    public async Task AddAsync(PatientAttachment attachment, CancellationToken cancellationToken)
    {
        await dbContext.PatientAttachments.AddAsync(attachment, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task<PatientAttachment?> FindByIdAsync(Guid id, CancellationToken cancellationToken) =>
        await dbContext.PatientAttachments.SingleOrDefaultAsync(attachment => attachment.Id == id, cancellationToken);

    public async Task<IReadOnlyList<PatientAttachment>> ListByPatientAsync(Guid patientId, int page, int pageSize, CancellationToken cancellationToken) =>
        await dbContext.PatientAttachments
            .Where(attachment => attachment.PatientId == patientId)
            .OrderByDescending(attachment => attachment.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

    public async Task<int> CountByPatientAsync(Guid patientId, CancellationToken cancellationToken) =>
        await dbContext.PatientAttachments.CountAsync(attachment => attachment.PatientId == patientId, cancellationToken);
}
