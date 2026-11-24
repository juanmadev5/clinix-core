using ClinixCore.Domain.ConsultationNotes;
using ClinixCore.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace ClinixCore.Infrastructure.ConsultationNotes;

public sealed class ConsultationNoteRepository(ClinixCoreDbContext dbContext) : IConsultationNoteRepository
{
    public async Task AddAsync(ConsultationNote note, CancellationToken cancellationToken)
    {
        await dbContext.ConsultationNotes.AddAsync(note, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<ConsultationNote>> ListByPatientAsync(Guid patientId, int page, int pageSize, CancellationToken cancellationToken) =>
        await dbContext.ConsultationNotes
            .Where(note => note.PatientId == patientId)
            .OrderByDescending(note => note.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

    public async Task<int> CountByPatientAsync(Guid patientId, CancellationToken cancellationToken) =>
        await dbContext.ConsultationNotes.CountAsync(note => note.PatientId == patientId, cancellationToken);
}
