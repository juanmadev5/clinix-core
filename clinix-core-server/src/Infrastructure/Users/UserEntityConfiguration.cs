using ClinixCore.Domain;
using ClinixCore.Domain.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinixCore.Infrastructure.Users;

/// <summary>
/// EF Core mapping for <see cref="User"/>, matching the schema created by
/// Infrastructure/db/migration/V001__create_users_table.sql. "created_at" is a DB-managed audit
/// column (default now()) that isn't part of the domain model yet, so it's intentionally left
/// unmapped here.
/// </summary>
public sealed class UserEntityConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.ToTable("users");

        builder.HasKey(user => user.Id);
        builder.Property(user => user.Id)
            .HasColumnName("id")
            .ValueGeneratedNever();

        builder.Property(user => user.Email)
            .HasColumnName("email")
            .IsRequired();
        builder.HasIndex(user => user.Email).IsUnique();

        builder.Property(user => user.PasswordHash)
            .HasColumnName("password_hash")
            .IsRequired();

        builder.Property(user => user.Role)
            .HasColumnName("role")
            .HasConversion(
                role => role.ToString(),
                value => Enum.Parse<Role>(value))
            .IsRequired();

        builder.Property(user => user.CreatedBy)
            .HasColumnName("created_by");
    }
}
