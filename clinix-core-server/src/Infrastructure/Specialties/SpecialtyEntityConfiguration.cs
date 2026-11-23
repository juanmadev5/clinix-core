using ClinixCore.Domain.Specialties;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinixCore.Infrastructure.Specialties;

/// <summary>
/// EF Core mapping for <see cref="Specialty"/>, matching the schema created by
/// Infrastructure/db/migration/V002__create_specialties_table.sql. The case-insensitive unique
/// constraint lives on a lower(name) expression index created directly by that script rather than
/// declared here, since this project's EF Core model only describes a schema DbUp already
/// created - it never generates or alters one.
/// </summary>
public sealed class SpecialtyEntityConfiguration : IEntityTypeConfiguration<Specialty>
{
    public void Configure(EntityTypeBuilder<Specialty> builder)
    {
        builder.ToTable("specialties");

        builder.HasKey(specialty => specialty.Id);
        builder.Property(specialty => specialty.Id)
            .HasColumnName("id")
            .ValueGeneratedNever();

        builder.Property(specialty => specialty.Name)
            .HasColumnName("name")
            .IsRequired();

        builder.Property(specialty => specialty.CreatedBy)
            .HasColumnName("created_by")
            .IsRequired();

        builder.Property(specialty => specialty.CreatedAt)
            .HasColumnName("created_at")
            .ValueGeneratedNever()
            .IsRequired();
    }
}
