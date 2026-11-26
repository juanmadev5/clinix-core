namespace ClinixCore.Domain.Queue;

/// <summary>
/// Which waiting-room queue transition a <see cref="QueueNotification"/> reports - a médico calling
/// a patient in, or finishing their consultation. Persisted nowhere; transmitted over the
/// real-time channel only, by name via <see cref="IQueueNotifier"/>'s implementation.
/// </summary>
public enum QueueEventType
{
    PatientCalled,
    AppointmentCompleted
}
