using ClinixCore.Domain.Appointments;
using ClinixCore.Domain.Patients;
using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Queue;

public sealed class MedicQueueSnapshotBuilder(
    IAppointmentRepository appointmentRepository,
    IPatientRepository patientRepository,
    TimeProvider timeProvider) : IMedicQueueSnapshotBuilder
{
    public async Task<IReadOnlyList<MedicQueueResponse>> BuildAsync(IReadOnlyList<User> medics, CancellationToken cancellationToken)
    {
        var today = DateOnly.FromDateTime(timeProvider.GetUtcNow().UtcDateTime);
        var inProgressByMedicId = new Dictionary<Guid, Appointment?>();
        var waitingByMedicId = new Dictionary<Guid, IReadOnlyList<Appointment>>();
        var patientIdsToResolve = new HashSet<Guid>();

        foreach (var medic in medics)
        {
            var inProgress = await appointmentRepository.FindInProgressByMedicAsync(medic.Id, cancellationToken);
            var waiting = await appointmentRepository.ListScheduledForTodayByMedicAsync(medic.Id, today, cancellationToken);

            inProgressByMedicId[medic.Id] = inProgress;
            waitingByMedicId[medic.Id] = waiting;

            if (inProgress is not null)
            {
                patientIdsToResolve.Add(inProgress.PatientId);
            }

            foreach (var waitingAppointment in waiting)
            {
                patientIdsToResolve.Add(waitingAppointment.PatientId);
            }
        }

        var patientNamesById = (await patientRepository.FindByIdsAsync(patientIdsToResolve.ToList(), cancellationToken))
            .ToDictionary(patient => patient.Id, patient => patient.FullName);

        return medics
            .Select(medic => ToMedicQueueResponse(medic, inProgressByMedicId[medic.Id], waitingByMedicId[medic.Id], patientNamesById))
            .ToList();
    }

    private static MedicQueueResponse ToMedicQueueResponse(
        User medic,
        Appointment? inProgress,
        IReadOnlyList<Appointment> waiting,
        IReadOnlyDictionary<Guid, string> patientNamesById)
    {
        CurrentPatientResponse? currentPatient = null;
        if (inProgress is not null && patientNamesById.TryGetValue(inProgress.PatientId, out var currentPatientName))
        {
            currentPatient = new CurrentPatientResponse(inProgress.Id, inProgress.PatientId, currentPatientName);
        }

        var waitingQueue = waiting
            .Where(appointment => patientNamesById.ContainsKey(appointment.PatientId))
            .Select(appointment => new WaitingPatientResponse(appointment.Id, appointment.PatientId, patientNamesById[appointment.PatientId], appointment.StartTime))
            .ToList();

        return new MedicQueueResponse(medic.Id, medic.FirstName, medic.LastName, medic.ConsultingRoomNumber, currentPatient, waitingQueue);
    }
}
