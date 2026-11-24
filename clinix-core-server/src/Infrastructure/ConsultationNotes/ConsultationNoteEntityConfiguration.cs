using ClinixCore.Domain.ConsultationNotes;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinixCore.Infrastructure.ConsultationNotes;

/// <summary>
/// EF Core mapping for <see cref="ConsultationNote"/>, matching the schema created by
/// Infrastructure/db/migration/V012__create_consultation_notes_table.sql. This project's EF Core
/// model only describes a schema DbUp already created - it never generates or alters one.
/// </summary>
public sealed class ConsultationNoteEntityConfiguration : IEntityTypeConfiguration<ConsultationNote>
{
    public void Configure(EntityTypeBuilder<ConsultationNote> builder)
    {
        builder.ToTable("consultation_notes");

        builder.HasKey(note => note.Id);
        builder.Property(note => note.Id)
            .HasColumnName("id")
            .ValueGeneratedNever();

        builder.Property(note => note.PatientId)
            .HasColumnName("patient_id")
            .IsRequired();
        builder.HasIndex(note => new { note.PatientId, note.CreatedAt });

        builder.Property(note => note.AppointmentId)
            .HasColumnName("appointment_id");

        builder.Property(note => note.AuthorId)
            .HasColumnName("author_id")
            .IsRequired();

        builder.Property(note => note.Content)
            .HasColumnName("content")
            .IsRequired();

        builder.Property(note => note.CreatedAt)
            .HasColumnName("created_at")
            .ValueGeneratedNever()
            .IsRequired();
    }
}
