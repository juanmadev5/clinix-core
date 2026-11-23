using FluentValidation;

namespace ClinixCore.Application.MedicSpecialties;

public sealed class ReplaceMedicSpecialtiesRequestValidator : AbstractValidator<ReplaceMedicSpecialtiesRequest>
{
    public ReplaceMedicSpecialtiesRequestValidator()
    {
        RuleForEach(request => request.Specialties).SetValidator(new MedicSpecialtyEnablementRequestValidator());

        RuleFor(request => request.Specialties)
            .Must(HaveNoDuplicateSpecialtyIds)
            .WithMessage("'Specialties' must not contain duplicate specialty ids.");
    }

    private static bool HaveNoDuplicateSpecialtyIds(IReadOnlyList<MedicSpecialtyEnablementRequest> specialties) =>
        specialties.Select(enablement => enablement.SpecialtyId).Distinct().Count() == specialties.Count;
}
