using Asp.Versioning;
using ClinixCore.Application.SystemMetrics;
using ClinixCore.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// Live system-health snapshot (process resource usage, HTTP request activity) for the sys_admin
/// observability panel - computed fresh on every call, nothing persisted. sys_admin-only; this is
/// operational/system data, never clinical patient data.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/sys-admin/system-metrics")]
[Authorize(Roles = nameof(Role.SysAdmin))]
public sealed class SystemMetricsController(ISystemMetricsService systemMetricsService) : ControllerBase
{
    // Mirrors the versioned route above with its ApiVersions.V1 substituted literally, so
    // RequestMetricsMiddleware can exclude this endpoint's own self-calls from the HTTP-activity
    // stats it reports - otherwise the endpoint's own CPU-sampling delay would dominate the very
    // latency figure it returns.
    public const string Route = "/api/v1/sys-admin/system-metrics";

    /// <summary>
    /// Returns a live snapshot of process resource usage and HTTP request activity.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(SystemMetricsResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<SystemMetricsResponse>> Get(CancellationToken cancellationToken)
    {
        var response = await systemMetricsService.GetSnapshotAsync(cancellationToken);
        return Ok(response);
    }
}
