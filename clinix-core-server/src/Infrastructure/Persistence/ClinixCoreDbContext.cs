using ClinixCore.Domain.Appointments;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.ConsultationNotes;
using ClinixCore.Domain.Corridors;
using ClinixCore.Domain.MedicCorridorAssignments;
using ClinixCore.Domain.MedicSchedules;
using ClinixCore.Domain.MedicSpecialties;
using ClinixCore.Domain.PatientAccess;
using ClinixCore.Domain.PatientAttachments;
using ClinixCore.Domain.PatientMedicalBackground;
using ClinixCore.Domain.Patients;
using ClinixCore.Domain.Prescriptions;
using ClinixCore.Domain.Specialties;
using ClinixCore.Domain.TechnicalErrors;
using ClinixCore.Domain.Users;
using Microsoft.EntityFrameworkCore;

namespace ClinixCore.Infrastructure.Persistence;

public sealed class ClinixCoreDbContext : DbContext
{
    public ClinixCoreDbContext(DbContextOptions<ClinixCoreDbContext> options) : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();

    public DbSet<Specialty> Specialties => Set<Specialty>();

    public DbSet<MedicScheduleBlock> MedicScheduleBlocks => Set<MedicScheduleBlock>();

    public DbSet<MedicSpecialty> MedicSpecialties => Set<MedicSpecialty>();

    public DbSet<Patient> Patients => Set<Patient>();

    public DbSet<Appointment> Appointments => Set<Appointment>();

    public DbSet<PatientAccessGrant> PatientAccessGrants => Set<PatientAccessGrant>();

    public DbSet<ConsultationNote> ConsultationNotes => Set<ConsultationNote>();

    public DbSet<Prescription> Prescriptions => Set<Prescription>();

    public DbSet<PatientMedicalBackgroundEntry> PatientMedicalBackgroundEntries => Set<PatientMedicalBackgroundEntry>();

    public DbSet<PatientAttachment> PatientAttachments => Set<PatientAttachment>();

    public DbSet<Corridor> Corridors => Set<Corridor>();

    public DbSet<ConsultingRoom> ConsultingRooms => Set<ConsultingRoom>();

    public DbSet<MedicCorridorAssignment> MedicCorridorAssignments => Set<MedicCorridorAssignment>();

    public DbSet<StoredAuditEvent> AuditEvents => Set<StoredAuditEvent>();

    public DbSet<TechnicalError> TechnicalErrors => Set<TechnicalError>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema(SchemaNames.ClinixCore);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(ClinixCoreDbContext).Assembly);
    }
}
