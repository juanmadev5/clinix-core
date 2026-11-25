using ClinixCore.Domain.PatientAttachments;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinixCore.Infrastructure.PatientAttachments;

/// <summary>
/// EF Core mapping for <see cref="PatientAttachment"/>, matching the schema created by
/// Infrastructure/db/migration/V015__create_patient_attachments_table.sql. This project's EF Core
/// model only describes a schema DbUp already created - it never generates or alters one.
/// </summary>
public sealed class PatientAttachmentEntityConfiguration : IEntityTypeConfiguration<PatientAttachment>
{
    public void Configure(EntityTypeBuilder<PatientAttachment> builder)
    {
        builder.ToTable("patient_attachments");

        builder.HasKey(attachment => attachment.Id);
        builder.Property(attachment => attachment.Id)
            .HasColumnName("id")
            .ValueGeneratedNever();

        builder.Property(attachment => attachment.PatientId)
            .HasColumnName("patient_id")
            .IsRequired();
        builder.HasIndex(attachment => new { attachment.PatientId, attachment.CreatedAt });

        builder.Property(attachment => attachment.AuthorId)
            .HasColumnName("author_id")
            .IsRequired();

        builder.Property(attachment => attachment.FileName)
            .HasColumnName("file_name")
            .IsRequired();

        builder.Property(attachment => attachment.ContentType)
            .HasColumnName("content_type")
            .IsRequired();

        builder.Property(attachment => attachment.FileSizeBytes)
            .HasColumnName("file_size_bytes")
            .IsRequired();

        builder.Property(attachment => attachment.StorageKey)
            .HasColumnName("storage_key")
            .IsRequired();

        builder.Property(attachment => attachment.CreatedAt)
            .HasColumnName("created_at")
            .ValueGeneratedNever()
            .IsRequired();
    }
}
