using Microsoft.EntityFrameworkCore;

namespace ClinixCore.Infrastructure.Persistence;

public sealed class ClinixCoreDbContext : DbContext
{
    public ClinixCoreDbContext(DbContextOptions<ClinixCoreDbContext> options) : base(options)
    {
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema(SchemaNames.ClinixCore);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(ClinixCoreDbContext).Assembly);
    }
}
