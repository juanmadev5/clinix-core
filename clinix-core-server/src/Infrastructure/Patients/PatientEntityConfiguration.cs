using ClinixCore.Domain.Patients;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinixCore.Infrastructure.Patients;

/// <summary>
/// EF Core mapping for <see cref="Patient"/>, matching the schema created by
/// Infrastructure/db/migration/V005__create_patients_table.sql and
/// V008__add_document_id_to_patients.sql. This project's EF Core model only describes a schema
/// DbUp already created - it never generates or alters one.
/// </summary>
public sealed class PatientEntityConfiguration : IEntityTypeConfiguration<Patient>
{
    public void Configure(EntityTypeBuilder<Patient> builder)
    {
        builder.ToTable("patients");

        builder.HasKey(patient => patient.Id);
        builder.Property(patient => patient.Id)
            .HasColumnName("id")
            .ValueGeneratedNever();

        builder.Property(patient => patient.FullName)
            .HasColumnName("full_name")
            .IsRequired();

        builder.Property(patient => patient.DocumentId)
            .HasColumnName("document_id")
            .IsRequired();

        builder.Property(patient => patient.DateOfBirth)
            .HasColumnName("date_of_birth")
            .IsRequired();

        builder.Property(patient => patient.Phone)
            .HasColumnName("phone");

        builder.Property(patient => patient.CreatedBy)
            .HasColumnName("created_by")
            .IsRequired();

        builder.Property(patient => patient.CreatedAt)
            .HasColumnName("created_at")
            .ValueGeneratedNever()
            .IsRequired();
    }
}
