namespace ClinixCore.Domain.Users;

/// <summary>
/// Derives the institution's current mode - clinic (an admin account exists, who then administers
/// every médico) vs. independent médico (none does, so the lone médico self-administers) - from
/// the single existence check this project uses everywhere instead of a separate settings table.
/// Shared by every feature whose permission rule branches on this (specialty creation, médico
/// schedule/specialty-enablement configuration), so the check itself is defined exactly once.
/// </summary>
public interface IInstitutionModeProvider
{
    Task<bool> IsClinicModeAsync(CancellationToken cancellationToken);
}
