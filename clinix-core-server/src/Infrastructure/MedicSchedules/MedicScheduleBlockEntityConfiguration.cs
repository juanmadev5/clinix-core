using ClinixCore.Domain.MedicSchedules;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinixCore.Infrastructure.MedicSchedules;

/// <summary>
/// EF Core mapping for <see cref="MedicScheduleBlock"/>, matching the schema created by
/// Infrastructure/db/migration/V003__create_medic_schedule_blocks_table.sql. This project's EF
/// Core model only describes a schema DbUp already created - it never generates or alters one.
/// </summary>
public sealed class MedicScheduleBlockEntityConfiguration : IEntityTypeConfiguration<MedicScheduleBlock>
{
    public void Configure(EntityTypeBuilder<MedicScheduleBlock> builder)
    {
        builder.ToTable("medic_schedule_blocks");

        builder.HasKey(block => block.Id);
        builder.Property(block => block.Id)
            .HasColumnName("id")
            .ValueGeneratedNever();

        builder.Property(block => block.MedicId)
            .HasColumnName("medic_id")
            .IsRequired();
        builder.HasIndex(block => block.MedicId);

        builder.Property(block => block.DayOfWeek)
            .HasColumnName("day_of_week")
            .HasConversion(
                dayOfWeek => dayOfWeek.ToString(),
                value => Enum.Parse<DayOfWeek>(value))
            .IsRequired();

        builder.Property(block => block.StartTime)
            .HasColumnName("start_time")
            .IsRequired();

        builder.Property(block => block.EndTime)
            .HasColumnName("end_time")
            .IsRequired();
    }
}
