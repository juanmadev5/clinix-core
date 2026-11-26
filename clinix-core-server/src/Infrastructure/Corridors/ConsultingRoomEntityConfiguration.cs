using ClinixCore.Domain.Corridors;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinixCore.Infrastructure.Corridors;

/// <summary>
/// EF Core mapping for <see cref="ConsultingRoom"/>, matching the schema created by
/// Infrastructure/db/migration/V018__create_consultorios_table.sql and renamed by
/// Infrastructure/db/migration/V023__rename_consultorio_to_consulting_room.sql. The
/// institution-wide unique constraint on <see cref="ConsultingRoom.Number"/> lives on a plain
/// index created directly by those scripts rather than declared here, since this project's EF
/// Core model only describes a schema DbUp already created - it never generates or alters one.
/// </summary>
public sealed class ConsultingRoomEntityConfiguration : IEntityTypeConfiguration<ConsultingRoom>
{
    public void Configure(EntityTypeBuilder<ConsultingRoom> builder)
    {
        builder.ToTable("consulting_rooms");

        builder.HasKey(consultingRoom => consultingRoom.Id);
        builder.Property(consultingRoom => consultingRoom.Id)
            .HasColumnName("id")
            .ValueGeneratedNever();

        builder.Property(consultingRoom => consultingRoom.CorridorId)
            .HasColumnName("corridor_id")
            .IsRequired();

        builder.Property(consultingRoom => consultingRoom.Number)
            .HasColumnName("number")
            .IsRequired();

        builder.Property(consultingRoom => consultingRoom.CreatedBy)
            .HasColumnName("created_by")
            .IsRequired();

        builder.Property(consultingRoom => consultingRoom.CreatedAt)
            .HasColumnName("created_at")
            .ValueGeneratedNever()
            .IsRequired();
    }
}
