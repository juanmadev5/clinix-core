using ClinixCore.Domain.Corridors;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinixCore.Infrastructure.Corridors;

/// <summary>
/// EF Core mapping for <see cref="Corridor"/>, matching the schema created by
/// Infrastructure/db/migration/V017__create_corridors_table.sql. This project's EF Core model only
/// describes a schema DbUp already created - it never generates or alters one.
/// </summary>
public sealed class CorridorEntityConfiguration : IEntityTypeConfiguration<Corridor>
{
    public void Configure(EntityTypeBuilder<Corridor> builder)
    {
        builder.ToTable("corridors");

        builder.HasKey(corridor => corridor.Id);
        builder.Property(corridor => corridor.Id)
            .HasColumnName("id")
            .ValueGeneratedNever();

        builder.Property(corridor => corridor.Name)
            .HasColumnName("name")
            .IsRequired();

        builder.Property(corridor => corridor.CreatedBy)
            .HasColumnName("created_by")
            .IsRequired();

        builder.Property(corridor => corridor.CreatedAt)
            .HasColumnName("created_at")
            .ValueGeneratedNever()
            .IsRequired();
    }
}
