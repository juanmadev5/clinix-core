namespace ClinixCore.Domain.Users;

public sealed class InstitutionModeProvider(IUserRepository userRepository) : IInstitutionModeProvider
{
    public Task<bool> IsClinicModeAsync(CancellationToken cancellationToken) =>
        userRepository.ExistsByRoleAsync(Role.Admin, cancellationToken);
}
