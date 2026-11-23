using ClinixCore.Domain.MedicSpecialties;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinixCore.Infrastructure.MedicSpecialties;

/// <summary>
/// EF Core mapping for <see cref="MedicSpecialty"/>, matching the schema created by
/// Infrastructure/db/migration/V004__create_medic_specialties_table.sql. This project's EF Core
/// model only describes a schema DbUp already created - it never generates or alters one.
/// </summary>
public sealed class MedicSpecialtyEntityConfiguration : IEntityTypeConfiguration<MedicSpecialty>
{
    public void Configure(EntityTypeBuilder<MedicSpecialty> builder)
    {
        builder.ToTable("medic_specialties");

        builder.HasKey(medicSpecialty => medicSpecialty.Id);
        builder.Property(medicSpecialty => medicSpecialty.Id)
            .HasColumnName("id")
            .ValueGeneratedNever();

        builder.Property(medicSpecialty => medicSpecialty.MedicId)
            .HasColumnName("medic_id")
            .IsRequired();
        builder.HasIndex(medicSpecialty => medicSpecialty.MedicId);

        builder.Property(medicSpecialty => medicSpecialty.SpecialtyId)
            .HasColumnName("specialty_id")
            .IsRequired();

        builder.Property(medicSpecialty => medicSpecialty.ConsultationDurationMinutes)
            .HasColumnName("consultation_duration_minutes")
            .IsRequired();
    }
}
