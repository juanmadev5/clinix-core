using ClinixCore.Infrastructure.Persistence;
using ClinixCore.Infrastructure.Persistence.Migrations;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.StackExchangeRedis;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace ClinixCore.Infrastructure;

public static class InfrastructureServiceCollectionExtensions
{
    // Namespaces every cache entry this app writes, since Redis is a shared instance also used
    // for unrelated purposes on this machine (see docs/conventions/local-environment.md).
    private const string RedisInstanceName = "clinixcore:";

    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var postgresConnectionString = ConnectionStringNames.RequirePostgres(configuration);
        var redisConnectionString = configuration.GetConnectionString(ConnectionStringNames.Redis)
            ?? throw new InvalidOperationException($"Missing connection string '{ConnectionStringNames.Redis}'.");

        services.Configure<MigrationOptions>(configuration.GetSection(MigrationOptions.SectionName));

        services.AddDbContext<ClinixCoreDbContext>(options => options.UseNpgsql(postgresConnectionString));

        services.AddStackExchangeRedisCache(options =>
        {
            options.Configuration = redisConnectionString;
            options.InstanceName = RedisInstanceName;
        });

        services.AddHealthChecks()
            .AddNpgSql(postgresConnectionString)
            .AddRedis(redisConnectionString);

        return services;
    }
}
