using ClinixCore.Domain.Specialties;
using ClinixCore.Domain.Users;
using Microsoft.EntityFrameworkCore;

namespace ClinixCore.Infrastructure.Persistence;

public sealed class ClinixCoreDbContext : DbContext
{
    public ClinixCoreDbContext(DbContextOptions<ClinixCoreDbContext> options) : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();

    public DbSet<Specialty> Specialties => Set<Specialty>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema(SchemaNames.ClinixCore);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(ClinixCoreDbContext).Assembly);
    }
}
