using ClinixCore.Domain;

namespace ClinixCore.Application.Medics;

/// <summary>
/// Assigns or clears a médico's own consultorio number - a plain integer, decoupled from the
/// display-managed pasillo/consultorio catalog. Permission follows the exact same
/// view/configure split every other médico-scoped configuration resource uses; see
/// <see cref="MedicConsultorioNumberService"/>.
/// </summary>
public interface IMedicConsultorioNumberService
{
    Task<MedicConsultorioNumberResponse> AssignConsultorioNumberAsync(
        Guid medicId,
        AssignConsultorioNumberRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken);
}
