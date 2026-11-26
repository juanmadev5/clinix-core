using Asp.Versioning;
using ClinixCore.Application.Pagination;
using ClinixCore.Application.TechnicalErrors;
using ClinixCore.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// Read-only query endpoint over every unhandled exception GlobalExceptionHandler has caught -
/// the "errores técnicos del sistema" half of the sys_admin observability panel. sys_admin-only.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/sys-admin/technical-errors")]
[Authorize(Roles = nameof(Role.SysAdmin))]
public sealed class TechnicalErrorsController(ITechnicalErrorService technicalErrorService) : ControllerBase
{
    /// <summary>
    /// Lists persisted technical errors, paginated, most recent first.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<TechnicalErrorResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<PagedResponse<TechnicalErrorResponse>>> List(
        [FromQuery(Name = "from")] DateTimeOffset? from = null,
        [FromQuery(Name = "to")] DateTimeOffset? to = null,
        [FromQuery(Name = "page")] int page = 1,
        [FromQuery(Name = "page_size")] int pageSize = PaginationDefaults.DefaultPageSize,
        CancellationToken cancellationToken = default)
    {
        var response = await technicalErrorService.ListTechnicalErrorsAsync(from, to, page, pageSize, cancellationToken);
        return Ok(response);
    }
}
