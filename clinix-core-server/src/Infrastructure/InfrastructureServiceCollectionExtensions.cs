using ClinixCore.Application.Auth;
using ClinixCore.Domain.Appointments;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Auth;
using ClinixCore.Domain.ConsultationNotes;
using ClinixCore.Domain.Corridors;
using ClinixCore.Domain.MedicCorridorAssignments;
using ClinixCore.Domain.MedicSchedules;
using ClinixCore.Domain.MedicSpecialties;
using ClinixCore.Domain.PatientAccess;
using ClinixCore.Domain.PatientAttachments;
using ClinixCore.Domain.PatientMedicalBackground;
using ClinixCore.Domain.Patients;
using ClinixCore.Domain.Prescriptions;
using ClinixCore.Domain.Specialties;
using ClinixCore.Domain.Users;
using ClinixCore.Infrastructure.Appointments;
using ClinixCore.Infrastructure.Auditing;
using ClinixCore.Infrastructure.ConsultationNotes;
using ClinixCore.Infrastructure.Auth;
using ClinixCore.Infrastructure.Corridors;
using ClinixCore.Infrastructure.MedicCorridorAssignments;
using ClinixCore.Infrastructure.MedicSchedules;
using ClinixCore.Infrastructure.MedicSpecialties;
using ClinixCore.Infrastructure.PatientAccess;
using ClinixCore.Infrastructure.PatientAttachments;
using ClinixCore.Infrastructure.PatientMedicalBackground;
using ClinixCore.Infrastructure.Patients;
using ClinixCore.Infrastructure.Persistence;
using ClinixCore.Infrastructure.Persistence.Migrations;
using ClinixCore.Infrastructure.Prescriptions;
using ClinixCore.Infrastructure.Specialties;
using ClinixCore.Infrastructure.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.StackExchangeRedis;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using StackExchange.Redis;

namespace ClinixCore.Infrastructure;

public static class InfrastructureServiceCollectionExtensions
{
    // Namespaces every cache entry this app writes, since Redis is a shared instance also used
    // for unrelated purposes on this machine, avoiding key collisions with other applications.
    private const string RedisInstanceName = "clinixcore:";

    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var postgresConnectionString = ConnectionStringNames.RequirePostgres(configuration);
        var redisConnectionString = ConnectionStringNames.RequireRedis(configuration);

        services.Configure<MigrationOptions>(configuration.GetSection(MigrationOptions.SectionName));
        services.Configure<JwtOptions>(configuration.GetSection(JwtOptions.SectionName));
        services.Configure<AttachmentStorageOptions>(configuration.GetSection(AttachmentStorageOptions.SectionName));

        services.AddDbContext<ClinixCoreDbContext>(options => options.UseNpgsql(postgresConnectionString));

        services.AddStackExchangeRedisCache(options =>
        {
            options.Configuration = redisConnectionString;
            options.InstanceName = RedisInstanceName;
        });

        // A second, direct connection to the same Redis instance alongside AddStackExchangeRedisCache
        // above - IDistributedCache's own key/value API has no atomic "check-and-increment" operation,
        // which the Redis-backed rate limiter (Api/RateLimiting) needs via a Lua script.
        services.AddSingleton<IConnectionMultiplexer>(_ => ConnectionMultiplexer.Connect(redisConnectionString));

        services.AddHealthChecks()
            .AddNpgSql(postgresConnectionString)
            .AddRedis(redisConnectionString);

        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<ISpecialtyRepository, SpecialtyRepository>();
        services.AddScoped<IMedicScheduleRepository, MedicScheduleRepository>();
        services.AddScoped<IMedicSpecialtyRepository, MedicSpecialtyRepository>();
        services.AddScoped<IPatientRepository, PatientRepository>();
        services.AddScoped<IAppointmentRepository, AppointmentRepository>();
        services.AddScoped<IPatientAccessGrantRepository, PatientAccessGrantRepository>();
        services.AddScoped<IConsultationNoteRepository, ConsultationNoteRepository>();
        services.AddScoped<IPrescriptionRepository, PrescriptionRepository>();
        services.AddScoped<IPatientMedicalBackgroundRepository, PatientMedicalBackgroundRepository>();
        services.AddScoped<IPatientAttachmentRepository, PatientAttachmentRepository>();
        services.AddScoped<ICorridorRepository, CorridorRepository>();
        services.AddScoped<IConsultingRoomRepository, ConsultingRoomRepository>();
        services.AddScoped<IMedicCorridorAssignmentRepository, MedicCorridorAssignmentRepository>();
        services.AddScoped<IAuditEventRepository, AuditEventRepository>();
        services.AddSingleton<IPasswordHasher, BCryptPasswordHasher>();
        services.AddSingleton<ITokenIssuer, JwtTokenIssuer>();
        services.AddSingleton<IRefreshTokenStore, RedisRefreshTokenStore>();
        // PersistingAuditLogger fans out to both the console sink (SerilogAuditLogger, registered
        // here as itself so the composite can depend on the concrete type) and a best-effort
        // Postgres write - see PersistingAuditLogger's own remarks.
        services.AddSingleton<SerilogAuditLogger>();
        services.AddSingleton<IAuditLogger, PersistingAuditLogger>();
        // IAmazonS3 (built once inside S3AttachmentStorage) is expensive to construct and safe to
        // reuse across requests - see S3AttachmentStorage's own remarks.
        services.AddSingleton<IAttachmentStorage, S3AttachmentStorage>();
        services.AddSingleton(TimeProvider.System);

        return services;
    }
}
