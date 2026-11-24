using ClinixCore.Domain.Appointments;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinixCore.Infrastructure.Appointments;

/// <summary>
/// EF Core mapping for <see cref="Appointment"/>, matching the schema created by
/// Infrastructure/db/migration/V006__create_appointments_table.sql. This project's EF Core model
/// only describes a schema DbUp already created - it never generates or alters one.
/// </summary>
public sealed class AppointmentEntityConfiguration : IEntityTypeConfiguration<Appointment>
{
    public void Configure(EntityTypeBuilder<Appointment> builder)
    {
        builder.ToTable("appointments");

        builder.HasKey(appointment => appointment.Id);
        builder.Property(appointment => appointment.Id)
            .HasColumnName("id")
            .ValueGeneratedNever();

        builder.Property(appointment => appointment.PatientId)
            .HasColumnName("patient_id")
            .IsRequired();

        builder.Property(appointment => appointment.MedicId)
            .HasColumnName("medic_id")
            .IsRequired();
        builder.HasIndex(appointment => new { appointment.MedicId, appointment.Date });

        builder.Property(appointment => appointment.SpecialtyId)
            .HasColumnName("specialty_id")
            .IsRequired();

        builder.Property(appointment => appointment.Date)
            .HasColumnName("date")
            .IsRequired();

        builder.Property(appointment => appointment.StartTime)
            .HasColumnName("start_time")
            .IsRequired();

        builder.Property(appointment => appointment.EndTime)
            .HasColumnName("end_time")
            .IsRequired();

        builder.Property(appointment => appointment.Status)
            .HasColumnName("status")
            .HasConversion(
                status => status.ToString(),
                value => Enum.Parse<AppointmentStatus>(value))
            .IsRequired();

        builder.Property(appointment => appointment.CreatedBy)
            .HasColumnName("created_by")
            .IsRequired();

        builder.Property(appointment => appointment.CreatedAt)
            .HasColumnName("created_at")
            .ValueGeneratedNever()
            .IsRequired();
    }
}
