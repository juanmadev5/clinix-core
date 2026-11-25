using ClinixCore.Domain.Prescriptions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinixCore.Infrastructure.Prescriptions;

/// <summary>
/// EF Core mapping for <see cref="Prescription"/>, matching the schema created by
/// Infrastructure/db/migration/V013__create_prescriptions_table.sql. This project's EF Core
/// model only describes a schema DbUp already created - it never generates or alters one.
/// </summary>
public sealed class PrescriptionEntityConfiguration : IEntityTypeConfiguration<Prescription>
{
    public void Configure(EntityTypeBuilder<Prescription> builder)
    {
        builder.ToTable("prescriptions");

        builder.HasKey(prescription => prescription.Id);
        builder.Property(prescription => prescription.Id)
            .HasColumnName("id")
            .ValueGeneratedNever();

        builder.Property(prescription => prescription.PatientId)
            .HasColumnName("patient_id")
            .IsRequired();
        builder.HasIndex(prescription => new { prescription.PatientId, prescription.CreatedAt });

        builder.Property(prescription => prescription.AppointmentId)
            .HasColumnName("appointment_id");

        builder.Property(prescription => prescription.AuthorId)
            .HasColumnName("author_id")
            .IsRequired();

        builder.Property(prescription => prescription.Medication)
            .HasColumnName("medication")
            .IsRequired();

        builder.Property(prescription => prescription.Dosage)
            .HasColumnName("dosage")
            .IsRequired();

        builder.Property(prescription => prescription.DurationDescription)
            .HasColumnName("duration_description")
            .IsRequired();

        builder.Property(prescription => prescription.CreatedAt)
            .HasColumnName("created_at")
            .ValueGeneratedNever()
            .IsRequired();
    }
}
