using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinixCore.Infrastructure.Auditing;

/// <summary>
/// EF Core mapping for <see cref="StoredAuditEvent"/>, matching the schema created by
/// Infrastructure/db/migration/V021__create_audit_events_table.sql. This project's EF Core model
/// only describes a schema DbUp already created - it never generates or alters one.
/// </summary>
public sealed class AuditEventEntityConfiguration : IEntityTypeConfiguration<StoredAuditEvent>
{
    public void Configure(EntityTypeBuilder<StoredAuditEvent> builder)
    {
        builder.ToTable("audit_events");

        builder.HasKey(auditEvent => auditEvent.Id);
        builder.Property(auditEvent => auditEvent.Id)
            .HasColumnName("id")
            .ValueGeneratedNever();

        builder.Property(auditEvent => auditEvent.OccurredAt)
            .HasColumnName("occurred_at")
            .IsRequired();

        builder.Property(auditEvent => auditEvent.Action)
            .HasColumnName("action")
            .IsRequired();

        builder.Property(auditEvent => auditEvent.ActorId)
            .HasColumnName("actor_id");

        builder.Property(auditEvent => auditEvent.ActorRole)
            .HasColumnName("actor_role")
            .HasConversion(
                role => role.HasValue ? role.Value.ToString() : null,
                value => value == null ? null : Enum.Parse<Role>(value));

        builder.Property(auditEvent => auditEvent.TargetId)
            .HasColumnName("target_id");

        builder.Property(auditEvent => auditEvent.TargetType)
            .HasColumnName("target_type");
    }
}
