using ClinixCore.Domain.Appointments;
using ClinixCore.Domain.Corridors;
using ClinixCore.Domain.MedicCorridorAssignments;
using ClinixCore.Domain.Patients;
using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Queue;

public sealed class CorridorQueueService(
    ICorridorRepository corridorRepository,
    IMedicCorridorAssignmentRepository medicCorridorAssignmentRepository,
    IUserRepository userRepository,
    IAppointmentRepository appointmentRepository,
    IPatientRepository patientRepository,
    TimeProvider timeProvider) : ICorridorQueueService
{
    public async Task<CorridorQueueResponse> GetQueueAsync(Guid corridorId, CancellationToken cancellationToken)
    {
        _ = await corridorRepository.FindByIdAsync(corridorId, cancellationToken) ?? throw new CorridorNotFoundException();

        var assignments = await medicCorridorAssignmentRepository.ListAllByCorridorAsync(corridorId, cancellationToken);
        var medicIds = assignments.Select(assignment => assignment.MedicId).ToList();
        var medicsById = (await userRepository.FindByIdsAsync(medicIds, cancellationToken)).ToDictionary(medic => medic.Id);

        var today = DateOnly.FromDateTime(timeProvider.GetUtcNow().UtcDateTime);
        var inProgressByMedicId = new Dictionary<Guid, Appointment?>();
        var waitingByMedicId = new Dictionary<Guid, IReadOnlyList<Appointment>>();
        var patientIdsToResolve = new HashSet<Guid>();

        foreach (var medicId in medicIds)
        {
            var inProgress = await appointmentRepository.FindInProgressByMedicAsync(medicId, cancellationToken);
            var waiting = await appointmentRepository.ListScheduledForTodayByMedicAsync(medicId, today, cancellationToken);

            inProgressByMedicId[medicId] = inProgress;
            waitingByMedicId[medicId] = waiting;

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

        var medicQueues = medicIds
            .Where(medicsById.ContainsKey)
            .Select(medicId => ToMedicQueueResponse(medicsById[medicId], inProgressByMedicId[medicId], waitingByMedicId[medicId], patientNamesById))
            .ToList();

        return new CorridorQueueResponse(corridorId, medicQueues);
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
