using System.Text;
using Asp.Versioning;
using ClinixCore.Api.Authorization;
using ClinixCore.Api.Cors;
using ClinixCore.Api.Correlation;
using ClinixCore.Api.ErrorHandling;
using ClinixCore.Api.Hubs;
using ClinixCore.Api.Observability;
using ClinixCore.Api.RateLimiting;
using ClinixCore.Api.ReverseProxy;
using ClinixCore.Api.Serialization;
using ClinixCore.Application.Appointments;
using ClinixCore.Application.Auditing;
using ClinixCore.Application.Auth;
using ClinixCore.Application.ConsultationNotes;
using ClinixCore.Application.Corridors;
using ClinixCore.Application.MedicCorridorAssignments;
using ClinixCore.Application.Medics;
using ClinixCore.Application.MedicSchedules;
using ClinixCore.Application.MedicSpecialties;
using ClinixCore.Application.PatientAccess;
using ClinixCore.Application.PatientAttachments;
using ClinixCore.Application.PatientMedicalBackground;
using ClinixCore.Application.Patients;
using ClinixCore.Application.Prescriptions;
using ClinixCore.Application.Queue;
using ClinixCore.Application.Specialties;
using ClinixCore.Application.Users;
using ClinixCore.Domain.Appointments;
using ClinixCore.Domain.ConsultationNotes;
using ClinixCore.Domain.Corridors;
using ClinixCore.Domain.MedicCorridorAssignments;
using ClinixCore.Domain.Medics;
using ClinixCore.Domain.PatientAccess;
using ClinixCore.Domain.PatientMedicalBackground;
using ClinixCore.Domain.Prescriptions;
using ClinixCore.Domain.Queue;
using ClinixCore.Domain.Users;
using ClinixCore.Infrastructure;
using ClinixCore.Infrastructure.Auth;
using ClinixCore.Infrastructure.Persistence.Migrations;
using ClinixCore.Infrastructure.Users;
using FluentValidation;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.IdentityModel.Tokens;
using Scalar.AspNetCore;
using Serilog;
using Serilog.Events;
using Serilog.Sinks.Grafana.Loki;

// A manually-run CLI mode, not part of the running app: prints a BCrypt hash (work factor 12,
// via the same BCryptPasswordHasher login verifies against) for the operator-run SQL INSERT that
// bootstraps the first sys_admin as a one-time manual step. Never auto-provisioned.
const string HashPasswordCommand = "hash-password";
if (args.Length == 2 && args[0] == HashPasswordCommand)
{
    var passwordHasher = new BCryptPasswordHasher();
    Console.WriteLine(passwordHasher.Hash(args[1]));
    return;
}

const string ConsoleOutputTemplate =
    "{Timestamp:yyyy-MM-dd HH:mm:ss.fff zzz} [{Level:u3}] {Message:lj} {Properties:j}{NewLine}{Exception}";

// The SignalR hub's query-string JWT (?access_token=..., needed because browsers can't set
// Authorization on the WebSocket/SSE transports SignalR falls back to) would otherwise leak into
// the console in cleartext: ASP.NET Core's own request-logging ("Request starting"/"Request
// finished", emitted under this exact category) logs the full URL including the query string at
// Information level. Only this category needs raising to Warning - every other
// Microsoft.AspNetCore category keeps its default level so other framework diagnostics stay
// visible.
const string HostingDiagnosticsCategory = "Microsoft.AspNetCore.Hosting.Diagnostics";

// Retained alongside Loki (the queryable, aggregated sink) specifically so logs still exist on
// disk if the Grafana stack is ever down or not yet deployed in an environment - 14 days is enough
// to debug a recent incident without the log directory growing unbounded.
const string LogsDirectoryName = "logs";
const int LogFileRetainedDayCount = 14;
const string LokiApplicationLabel = "clinix-core-server";

// A bootstrap logger, replaced below by the fully-configured one once configuration/DI are
// available - see Serilog.AspNetCore's two-stage initialization. Still useful standalone: it's
// what reports a fatal startup exception thrown before that replacement ever runs.
Log.Logger = new LoggerConfiguration()
    .MinimumLevel.Override(HostingDiagnosticsCategory, LogEventLevel.Warning)
    .Enrich.FromLogContext()
    .WriteTo.Console(outputTemplate: ConsoleOutputTemplate)
    .CreateBootstrapLogger();

try
{
    var builder = WebApplication.CreateBuilder(args);

    var observabilityOptions = builder.Configuration.GetSection(ObservabilityOptions.SectionName).Get<ObservabilityOptions>()
        ?? throw new InvalidOperationException($"Missing '{ObservabilityOptions.SectionName}' configuration section.");

    builder.Services.AddSerilog((_, loggerConfiguration) => loggerConfiguration
        .MinimumLevel.Override(HostingDiagnosticsCategory, LogEventLevel.Warning)
        .Enrich.FromLogContext()
        .WriteTo.Console(outputTemplate: ConsoleOutputTemplate)
        .WriteTo.File(
            Path.Combine(LogsDirectoryName, "clinixcore-.log"),
            outputTemplate: ConsoleOutputTemplate,
            rollingInterval: RollingInterval.Day,
            retainedFileCountLimit: LogFileRetainedDayCount)
        .WriteTo.GrafanaLoki(
            observabilityOptions.LokiUrl,
            labels: [new LokiLabel { Key = "app", Value = LokiApplicationLabel }]));

    builder.Services.AddControllers(options => options.Filters.Add<AccountStatusAuthorizationFilter>())
        .AddJsonOptions(options => JsonWireFormatPolicy.Apply(options.JsonSerializerOptions))
        .ConfigureApiBehaviorOptions(options =>
        {
            options.InvalidModelStateResponseFactory = InvalidModelStateResponseFactory.Create;
        });

    // Microsoft.AspNetCore.OpenApi's schema generator reads Microsoft.AspNetCore.Http.Json's own
    // JsonOptions (via IOptions<JsonOptions>, confirmed by decompiling OpenApiSchemaService) - a
    // completely separate options type from the Mvc.JsonOptions configured above via
    // AddJsonOptions(), so it needs this same policy applied here too or the generated schema
    // describes a different casing than what the controllers actually serialize.
    builder.Services.ConfigureHttpJsonOptions(options => JsonWireFormatPolicy.Apply(options.SerializerOptions));

    // Microsoft.AspNetCore.OpenApi's generator only ever includes an action whose ApiExplorer
    // GroupName matches the document name it's building - a plain services.AddOpenApi() builds a
    // "v1" document, but Asp.Versioning's own ApiExplorer groups every versioned action under its
    // formatted version string instead, so the two never matched and the document came out with no
    // paths at all. Asp.Versioning.OpenApi's AddOpenApi() replaces it with one document per
    // discovered API version, pre-wired to that version's own GroupName.
    builder.Services.AddApiVersioning(options => options.ApiVersionReader = new UrlSegmentApiVersionReader())
        .AddMvc()
        .AddApiExplorer(options =>
        {
            options.GroupNameFormat = "'v'VVV";
            options.SubstituteApiVersionInUrl = true;
        })
        .AddOpenApi();

    builder.Services.AddProblemDetails();
    builder.Services.AddExceptionHandler<ValidationExceptionHandler>();
    builder.Services.AddExceptionHandler<InvalidCredentialsExceptionHandler>();
    builder.Services.AddExceptionHandler<RefreshTokenInvalidExceptionHandler>();
    builder.Services.AddExceptionHandler<RefreshTokenReusedExceptionHandler>();
    builder.Services.AddExceptionHandler<EmailAlreadyRegisteredExceptionHandler>();
    builder.Services.AddExceptionHandler<UserCreationNotAllowedExceptionHandler>();
    builder.Services.AddExceptionHandler<UserNotFoundExceptionHandler>();
    builder.Services.AddExceptionHandler<UserStatusChangeNotAllowedExceptionHandler>();
    builder.Services.AddExceptionHandler<UserAlreadyDeactivatedExceptionHandler>();
    builder.Services.AddExceptionHandler<UserAlreadyActiveExceptionHandler>();
    builder.Services.AddExceptionHandler<UserPasswordResetNotAllowedExceptionHandler>();
    builder.Services.AddExceptionHandler<AccountDeactivatedExceptionHandler>();
    builder.Services.AddExceptionHandler<PasswordChangeRequiredExceptionHandler>();
    builder.Services.AddExceptionHandler<SpecialtyNameAlreadyRegisteredExceptionHandler>();
    builder.Services.AddExceptionHandler<SpecialtyCreationNotAllowedExceptionHandler>();
    builder.Services.AddExceptionHandler<MedicNotFoundExceptionHandler>();
    builder.Services.AddExceptionHandler<MedicConfigurationNotAllowedExceptionHandler>();
    builder.Services.AddExceptionHandler<ScheduleBlockOverlapExceptionHandler>();
    builder.Services.AddExceptionHandler<UnknownSpecialtyExceptionHandler>();
    builder.Services.AddExceptionHandler<PatientNotFoundExceptionHandler>();
    builder.Services.AddExceptionHandler<PatientDocumentIdAlreadyRegisteredExceptionHandler>();
    builder.Services.AddExceptionHandler<MedicSpecialtyNotEnabledExceptionHandler>();
    builder.Services.AddExceptionHandler<AppointmentNotFoundExceptionHandler>();
    builder.Services.AddExceptionHandler<AppointmentSlotUnavailableExceptionHandler>();
    builder.Services.AddExceptionHandler<InvalidAppointmentSlotExceptionHandler>();
    builder.Services.AddExceptionHandler<AppointmentAlreadyCancelledExceptionHandler>();
    builder.Services.AddExceptionHandler<AppointmentActionNotAllowedExceptionHandler>();
    builder.Services.AddExceptionHandler<QueueActionNotAllowedExceptionHandler>();
    builder.Services.AddExceptionHandler<NoAppointmentWaitingExceptionHandler>();
    builder.Services.AddExceptionHandler<MedicAlreadyAttendingExceptionHandler>();
    builder.Services.AddExceptionHandler<AppointmentNotInProgressExceptionHandler>();
    builder.Services.AddExceptionHandler<PatientAccessGrantNotAllowedExceptionHandler>();
    builder.Services.AddExceptionHandler<PatientAccessGranteeNotEligibleExceptionHandler>();
    builder.Services.AddExceptionHandler<PatientAccessGrantConcurrencyExceptionHandler>();
    builder.Services.AddExceptionHandler<PatientAccessDeniedExceptionHandler>();
    builder.Services.AddExceptionHandler<InvalidConsultationNoteAppointmentExceptionHandler>();
    builder.Services.AddExceptionHandler<InvalidPrescriptionAppointmentExceptionHandler>();
    builder.Services.AddExceptionHandler<PatientMedicalBackgroundEntryNotFoundExceptionHandler>();
    builder.Services.AddExceptionHandler<PatientMedicalBackgroundEntryAlreadyDeactivatedExceptionHandler>();
    builder.Services.AddExceptionHandler<PatientAttachmentNotFoundExceptionHandler>();
    builder.Services.AddExceptionHandler<CorridorNotFoundExceptionHandler>();
    builder.Services.AddExceptionHandler<ConsultingRoomNumberAlreadyRegisteredExceptionHandler>();
    builder.Services.AddExceptionHandler<MedicNotEligibleForCorridorAssignmentExceptionHandler>();
    builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

    builder.Services.AddInfrastructure(builder.Configuration);

    builder.Services.AddValidatorsFromAssemblyContaining<LoginRequestValidator>();
    builder.Services.AddScoped<IAuthenticationService, AuthenticationService>();
    builder.Services.AddScoped<IRefreshTokenService, RefreshTokenService>();
    builder.Services.AddScoped<IChangePasswordService, ChangePasswordService>();
    builder.Services.AddScoped<IRequestAccountStatusGuard, RequestAccountStatusGuard>();
    builder.Services.AddScoped<IUserCreationService, UserCreationService>();
    builder.Services.AddScoped<IUserDeactivationService, UserDeactivationService>();
    builder.Services.AddScoped<IPasswordResetService, PasswordResetService>();
    builder.Services.AddScoped<IUserListingService, UserListingService>();
    builder.Services.AddScoped<ISpecialtyService, SpecialtyService>();
    builder.Services.AddScoped<IInstitutionModeProvider, InstitutionModeProvider>();
    builder.Services.AddScoped<IMedicAccessGuard, MedicAccessGuard>();
    builder.Services.AddScoped<IMedicScheduleService, MedicScheduleService>();
    builder.Services.AddScoped<IMedicSpecialtyService, MedicSpecialtyService>();
    builder.Services.AddScoped<IPatientService, PatientService>();
    builder.Services.AddScoped<IPatientLookupService, PatientLookupService>();
    builder.Services.AddScoped<IAppointmentAccessGuard, AppointmentAccessGuard>();
    builder.Services.AddScoped<IAppointmentResponseBuilder, AppointmentResponseBuilder>();
    builder.Services.AddScoped<IAppointmentService, AppointmentService>();
    builder.Services.AddScoped<IPatientAccessGuard, PatientAccessGuard>();
    builder.Services.AddScoped<IPatientAccessGrantService, PatientAccessGrantService>();
    builder.Services.AddScoped<IConsultationNoteService, ConsultationNoteService>();
    builder.Services.AddScoped<IPrescriptionService, PrescriptionService>();
    builder.Services.AddScoped<IPatientMedicalBackgroundService, PatientMedicalBackgroundService>();
    builder.Services.AddScoped<IPatientAttachmentService, PatientAttachmentService>();
    builder.Services.AddScoped<IMedicConsultingRoomNumberService, MedicConsultingRoomNumberService>();
    builder.Services.AddScoped<ICorridorService, CorridorService>();
    builder.Services.AddScoped<IConsultingRoomService, ConsultingRoomService>();
    builder.Services.AddScoped<IMedicCorridorAssignmentService, MedicCorridorAssignmentService>();
    builder.Services.AddScoped<IMedicQueueSnapshotBuilder, MedicQueueSnapshotBuilder>();
    builder.Services.AddScoped<ICorridorQueueService, CorridorQueueService>();
    builder.Services.AddScoped<IMedicQueueService, MedicQueueService>();
    builder.Services.AddScoped<IAuditEventService, AuditEventService>();
    builder.Services.AddSingleton<IQueueNotifier, SignalRQueueNotifier>();
    builder.Services.AddObservabilityMetrics(LokiApplicationLabel);

    var redisConnectionString = ConnectionStringNames.RequireRedis(builder.Configuration);
    builder.Services.AddSignalR()
        .AddJsonProtocol(options => JsonWireFormatPolicy.Apply(options.PayloadSerializerOptions))
        .AddStackExchangeRedis(redisConnectionString);

    var jwtOptions = builder.Configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>()
        ?? throw new InvalidOperationException($"Missing '{JwtOptions.SectionName}' configuration section.");
    JwtSigningKeyGuard.EnsureSufficientLength(jwtOptions.SigningKey);

    builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
        .AddJwtBearer(options =>
        {
            options.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidIssuer = jwtOptions.Issuer,
                ValidateAudience = true,
                ValidAudience = jwtOptions.Audience,
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOptions.SigningKey)),
                ValidateLifetime = true
            };
            options.Events = new JwtBearerEvents
            {
                // Browsers can't set the Authorization header on the WebSocket/Server-Sent-Events
                // transports SignalR falls back to, so its JS client instead sends the access token
                // as an "access_token" query string parameter for those transports - read it from
                // there, but only for the one hub path, never for a plain REST call.
                OnMessageReceived = context =>
                {
                    var accessToken = context.Request.Query["access_token"];
                    if (!string.IsNullOrEmpty(accessToken) && context.HttpContext.Request.Path.StartsWithSegments(CorridorQueueHub.Route))
                    {
                        context.Token = accessToken;
                    }

                    return Task.CompletedTask;
                }
            };
        });
    builder.Services.AddAuthorization(options =>
    {
        // Secure by default: any future endpoint/action that forgets its own [Authorize] attribute
        // is unreachable rather than silently public. Genuinely public actions opt out explicitly
        // via [AllowAnonymous]/.AllowAnonymous().
        options.FallbackPolicy = new AuthorizationPolicyBuilder()
            .RequireAuthenticatedUser()
            .Build();
    });

    builder.Services.AddAuthRateLimiting();

    builder.Services.AddConfiguredForwardedHeaders(builder.Configuration);

    builder.Services.AddConfiguredCors(builder.Configuration);

    var app = builder.Build();

    app.Services.ApplyPendingMigrations(app.Configuration);

    // Must run before anything that reads HttpContext.Connection.RemoteIpAddress or
    // Request.Scheme - the per-IP rate limiter and the HTTPS redirect/HSTS below both do, and both
    // need to see the real client IP/scheme nginx forwarded rather than nginx's own.
    app.UseForwardedHeaders();

    app.UseCorrelationId();
    app.UseSerilogRequestLogging();
    app.UseExceptionHandler();

    if (app.Environment.IsDevelopment())
    {
        // WithDocumentPerVersion() is the other half of the AddOpenApi() wiring above - without it,
        // the endpoint always serves the single unversioned document rather than the one generated
        // per discovered API version.
        app.MapOpenApi().WithDocumentPerVersion().AllowAnonymous();
        app.MapScalarApiReference().AllowAnonymous();
    }
    else
    {
        app.UseHsts();
    }

    app.UseHttpsRedirection();

    // Per ASP.NET Core's documented middleware order, CORS runs after routing and before
    // authentication/authorization - a preflight OPTIONS request carries no credentials, so it
    // must be answered before either of those would otherwise reject it.
    app.UseCors(CorsPolicyNames.Frontend);

    app.UseAuthentication();
    app.UseAuthorization();
    app.UseRateLimiter();

    app.MapControllers();
    app.MapHub<CorridorQueueHub>(CorridorQueueHub.Route);
    app.MapHealthChecks("/health").AllowAnonymous().DisableHttpMetrics();
    // Scraped directly by Prometheus, not a browser/authenticated client - no [Authorize]/token on
    // this endpoint is the documented, standard posture for a Prometheus scrape target.
    // DisableHttpMetrics() keeps the scrape's own request out of the HTTP-duration metric it serves,
    // since otherwise every scrape would show up as a data point about itself.
    app.MapPrometheusScrapingEndpoint().AllowAnonymous().DisableHttpMetrics();

    app.Run();
}
catch (Exception ex)
{
    Log.Fatal(ex, "Application terminated unexpectedly");
}
finally
{
    Log.CloseAndFlush();
}
