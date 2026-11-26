using ClinixCore.Domain.Corridors;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinixCore.Infrastructure.Corridors;

/// <summary>
/// EF Core mapping for <see cref="Consultorio"/>, matching the schema created by
/// Infrastructure/db/migration/V018__create_consultorios_table.sql. The institution-wide unique
/// constraint on <see cref="Consultorio.Number"/> lives on a plain index created directly by that
/// script rather than declared here, since this project's EF Core model only describes a schema
/// DbUp already created - it never generates or alters one.
/// </summary>
public sealed class ConsultorioEntityConfiguration : IEntityTypeConfiguration<Consultorio>
{
    public void Configure(EntityTypeBuilder<Consultorio> builder)
    {
        builder.ToTable("consultorios");

        builder.HasKey(consultorio => consultorio.Id);
        builder.Property(consultorio => consultorio.Id)
            .HasColumnName("id")
            .ValueGeneratedNever();

        builder.Property(consultorio => consultorio.CorridorId)
            .HasColumnName("corridor_id")
            .IsRequired();

        builder.Property(consultorio => consultorio.Number)
            .HasColumnName("number")
            .IsRequired();

        builder.Property(consultorio => consultorio.CreatedBy)
            .HasColumnName("created_by")
            .IsRequired();

        builder.Property(consultorio => consultorio.CreatedAt)
            .HasColumnName("created_at")
            .ValueGeneratedNever()
            .IsRequired();
    }
}
