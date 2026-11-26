using System.Security.Claims;
using Asp.Versioning;
using ClinixCore.Application.Corridors;
using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// Consultorio ("room") registration and listing within a given corridor - `display`-only, same
/// coarse narrowing as <see cref="CorridorsController"/>.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/corridors/{corridorId:guid}/consultorios")]
[Authorize(Roles = nameof(Role.Display))]
public sealed class ConsultoriosController(
    IValidator<CreateConsultorioRequest> createConsultorioRequestValidator,
    IConsultorioService consultorioService) : ControllerBase
{
    /// <summary>
    /// Registers a new consultorio within the given corridor. The requested number must not
    /// already belong to a consultorio anywhere in the institution; see
    /// <see cref="IConsultorioService"/>.
    /// </summary>
    [HttpPost]
    [ProducesResponseType(typeof(ConsultorioResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ConsultorioResponse>> Create(
        Guid corridorId,
        [FromBody] CreateConsultorioRequest request,
        CancellationToken cancellationToken)
    {
        await createConsultorioRequestValidator.ValidateAndThrowAsync(request, cancellationToken);

        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await consultorioService.CreateConsultorioAsync(corridorId, request, actingUserId, actingUserRole, cancellationToken);

        return Created($"{Request.Path}/{response.ConsultorioId}", response);
    }

    /// <summary>
    /// Lists a corridor's consultorios, paginated.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<ConsultorioResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<PagedResponse<ConsultorioResponse>>> List(
        Guid corridorId,
        [FromQuery(Name = "page")] int page = 1,
        [FromQuery(Name = "page_size")] int pageSize = PaginationDefaults.DefaultPageSize,
        CancellationToken cancellationToken = default)
    {
        var response = await consultorioService.ListConsultoriosAsync(corridorId, page, pageSize, cancellationToken);
        return Ok(response);
    }
}
