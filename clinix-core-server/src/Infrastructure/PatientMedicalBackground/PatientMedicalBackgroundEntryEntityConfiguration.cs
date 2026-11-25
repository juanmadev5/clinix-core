using ClinixCore.Domain.PatientMedicalBackground;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinixCore.Infrastructure.PatientMedicalBackground;

/// <summary>
/// EF Core mapping for <see cref="PatientMedicalBackgroundEntry"/>, matching the schema created by
/// Infrastructure/db/migration/V014__create_patient_medical_background_table.sql. This project's
/// EF Core model only describes a schema DbUp already created - it never generates or alters one.
/// </summary>
public sealed class PatientMedicalBackgroundEntryEntityConfiguration : IEntityTypeConfiguration<PatientMedicalBackgroundEntry>
{
    public void Configure(EntityTypeBuilder<PatientMedicalBackgroundEntry> builder)
    {
        builder.ToTable("patient_medical_background_entries");

        builder.HasKey(entry => entry.Id);
        builder.Property(entry => entry.Id)
            .HasColumnName("id")
            .ValueGeneratedNever();

        builder.Property(entry => entry.PatientId)
            .HasColumnName("patient_id")
            .IsRequired();
        builder.HasIndex(entry => new { entry.PatientId, entry.CreatedAt });

        builder.Property(entry => entry.Type)
            .HasColumnName("type")
            .HasConversion(
                type => type.ToString(),
                value => Enum.Parse<PatientMedicalBackgroundEntryType>(value))
            .IsRequired();

        builder.Property(entry => entry.Description)
            .HasColumnName("description")
            .IsRequired();

        builder.Property(entry => entry.AuthorId)
            .HasColumnName("author_id")
            .IsRequired();

        builder.Property(entry => entry.CreatedAt)
            .HasColumnName("created_at")
            .ValueGeneratedNever()
            .IsRequired();

        builder.Property(entry => entry.IsActive)
            .HasColumnName("is_active")
            .IsRequired();
    }
}
