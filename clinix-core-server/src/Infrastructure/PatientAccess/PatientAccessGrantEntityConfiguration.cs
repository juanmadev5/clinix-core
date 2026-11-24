using ClinixCore.Domain.PatientAccess;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinixCore.Infrastructure.PatientAccess;

/// <summary>
/// EF Core mapping for <see cref="PatientAccessGrant"/>, matching the schema created by
/// Infrastructure/db/migration/V011__create_patient_access_grants_table.sql. This project's EF
/// Core model only describes a schema DbUp already created - it never generates or alters one.
/// </summary>
public sealed class PatientAccessGrantEntityConfiguration : IEntityTypeConfiguration<PatientAccessGrant>
{
    public void Configure(EntityTypeBuilder<PatientAccessGrant> builder)
    {
        builder.ToTable("patient_access_grants");

        builder.HasKey(grant => grant.Id);
        builder.Property(grant => grant.Id)
            .HasColumnName("id")
            .ValueGeneratedNever();

        builder.Property(grant => grant.PatientId)
            .HasColumnName("patient_id")
            .IsRequired();

        builder.Property(grant => grant.GranteeUserId)
            .HasColumnName("grantee_user_id")
            .IsRequired();

        // Matches the migration's plain (not expression-based) unique constraint exactly, unlike
        // e.g. SpecialtyEntityConfiguration's case-insensitive name index, so declaring it here is
        // safe and accurate.
        builder.HasIndex(grant => new { grant.PatientId, grant.GranteeUserId })
            .IsUnique();

        builder.Property(grant => grant.GrantedBy)
            .HasColumnName("granted_by")
            .IsRequired();

        builder.Property(grant => grant.GrantedAt)
            .HasColumnName("granted_at")
            .ValueGeneratedNever()
            .IsRequired();
    }
}
