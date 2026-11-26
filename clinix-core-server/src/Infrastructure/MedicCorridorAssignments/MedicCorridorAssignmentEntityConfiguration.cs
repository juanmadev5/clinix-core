using ClinixCore.Domain.MedicCorridorAssignments;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinixCore.Infrastructure.MedicCorridorAssignments;

/// <summary>
/// EF Core mapping for <see cref="MedicCorridorAssignment"/>, matching the schema created by
/// Infrastructure/db/migration/V019__create_medic_corridor_assignments_table.sql. The
/// one-assignment-per-médico constraint lives on a unique index on <c>medic_id</c> created
/// directly by that script rather than declared here, since this project's EF Core model only
/// describes a schema DbUp already created - it never generates or alters one.
/// </summary>
public sealed class MedicCorridorAssignmentEntityConfiguration : IEntityTypeConfiguration<MedicCorridorAssignment>
{
    public void Configure(EntityTypeBuilder<MedicCorridorAssignment> builder)
    {
        builder.ToTable("medic_corridor_assignments");

        builder.HasKey(assignment => assignment.Id);
        builder.Property(assignment => assignment.Id)
            .HasColumnName("id")
            .ValueGeneratedNever();

        builder.Property(assignment => assignment.MedicId)
            .HasColumnName("medic_id")
            .IsRequired();

        builder.Property(assignment => assignment.CorridorId)
            .HasColumnName("corridor_id")
            .IsRequired();
        builder.HasIndex(assignment => assignment.CorridorId);

        builder.Property(assignment => assignment.AssignedBy)
            .HasColumnName("assigned_by")
            .IsRequired();

        builder.Property(assignment => assignment.AssignedAt)
            .HasColumnName("assigned_at")
            .ValueGeneratedNever()
            .IsRequired();
    }
}
