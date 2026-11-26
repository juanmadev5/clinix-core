using ClinixCore.Domain.TechnicalErrors;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinixCore.Infrastructure.TechnicalErrors;

/// <summary>
/// EF Core mapping for <see cref="TechnicalError"/>, matching the schema created by
/// Infrastructure/db/migration/V022__create_technical_errors_table.sql. This project's EF Core
/// model only describes a schema DbUp already created - it never generates or alters one.
/// </summary>
public sealed class TechnicalErrorEntityConfiguration : IEntityTypeConfiguration<TechnicalError>
{
    public void Configure(EntityTypeBuilder<TechnicalError> builder)
    {
        builder.ToTable("technical_errors");

        builder.HasKey(technicalError => technicalError.Id);
        builder.Property(technicalError => technicalError.Id)
            .HasColumnName("id")
            .ValueGeneratedNever();

        builder.Property(technicalError => technicalError.OccurredAt)
            .HasColumnName("occurred_at")
            .IsRequired();

        builder.Property(technicalError => technicalError.ExceptionType)
            .HasColumnName("exception_type")
            .IsRequired();

        builder.Property(technicalError => technicalError.Message)
            .HasColumnName("message")
            .IsRequired();

        builder.Property(technicalError => technicalError.RequestPath)
            .HasColumnName("request_path")
            .IsRequired();

        builder.Property(technicalError => technicalError.RequestMethod)
            .HasColumnName("request_method")
            .IsRequired();

        builder.Property(technicalError => technicalError.CorrelationId)
            .HasColumnName("correlation_id");
    }
}
