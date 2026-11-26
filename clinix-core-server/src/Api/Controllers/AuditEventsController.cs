using Asp.Versioning;
using ClinixCore.Application.Auditing;
using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// Read-only query endpoint over the persisted audit trail (security/access events and
/// business-action traceability) backing the sys_admin observability panel. sys_admin-only - it
/// never accesses clinical patient data, and <see cref="Domain.Auditing.AuditEvent"/> has no field
/// capable of carrying any.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/sys-admin/audit-events")]
[Authorize(Roles = nameof(Role.SysAdmin))]
public sealed class AuditEventsController(IAuditEventService auditEventService) : ControllerBase
{
    /// <summary>
    /// Lists persisted audit events, paginated, most recent first. <paramref name="action"/>
    /// matches by prefix (e.g. "auth." returns every auth-related action), not exact equality.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<AuditEventResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<PagedResponse<AuditEventResponse>>> List(
        [FromQuery(Name = "action")] string? action = null,
        [FromQuery(Name = "actor_id")] Guid? actorId = null,
        [FromQuery(Name = "from")] DateTimeOffset? from = null,
        [FromQuery(Name = "to")] DateTimeOffset? to = null,
        [FromQuery(Name = "page")] int page = 1,
        [FromQuery(Name = "page_size")] int pageSize = PaginationDefaults.DefaultPageSize,
        CancellationToken cancellationToken = default)
    {
        var response = await auditEventService.ListAuditEventsAsync(action, actorId, from, to, page, pageSize, cancellationToken);
        return Ok(response);
    }
}
