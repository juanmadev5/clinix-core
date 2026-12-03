using ClinixCore.Domain.Appointments;
using ClinixCore.Domain.Patients;
using ClinixCore.Domain.Specialties;
using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Appointments;

/// <summary>
/// Every referenced patient, médico, and specialty is guaranteed to resolve: appointments hold
/// foreign keys to all three, and none of them is ever hard-deleted (accounts are only
/// deactivated), so a missing name here would be a broken invariant rather than a case to
/// tolerate.
/// </summary>
public sealed class AppointmentResponseBuilder(
    IPatientRepository patientRepository,
    IUserRepository userRepository,
    ISpecialtyRepository specialtyRepository) : IAppointmentResponseBuilder
{
    public async Task<IReadOnlyList<AppointmentResponse>> BuildAsync(IReadOnlyList<Appointment> appointments, CancellationToken cancellationToken)
    {
        if (appointments.Count == 0)
        {
            return [];
        }

        var patientIds = appointments.Select(appointment => appointment.PatientId).Distinct().ToList();
        var medicIds = appointments.Select(appointment => appointment.MedicId).Distinct().ToList();
        var specialtyIds = appointments.Select(appointment => appointment.SpecialtyId).Distinct().ToList();

        var patientsById = (await patientRepository.FindByIdsAsync(patientIds, cancellationToken)).ToDictionary(patient => patient.Id);
        var medicsById = (await userRepository.FindByIdsAsync(medicIds, cancellationToken)).ToDictionary(medic => medic.Id);
        var specialtiesById = (await specialtyRepository.FindByIdsAsync(specialtyIds, cancellationToken)).ToDictionary(specialty => specialty.Id);

        return appointments
            .Select(appointment => ToResponse(
                appointment,
                patientsById[appointment.PatientId],
                medicsById[appointment.MedicId],
                specialtiesById[appointment.SpecialtyId]))
            .ToList();
    }

    private static AppointmentResponse ToResponse(Appointment appointment, Patient patient, User medic, Specialty specialty) =>
        new(
            appointment.Id,
            appointment.PatientId,
            patient.FullName,
            appointment.MedicId,
            medic.FirstName,
            medic.LastName,
            appointment.SpecialtyId,
            specialty.Name,
            appointment.Date,
            appointment.StartTime,
            appointment.EndTime,
            appointment.Status);
}
