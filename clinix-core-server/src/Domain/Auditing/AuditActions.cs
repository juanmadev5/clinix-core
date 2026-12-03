namespace ClinixCore.Domain.Auditing;

/// <summary>
/// Every <see cref="AuditEvent.Action"/> string this project emits, as named constants rather than
/// a literal repeated at each call site - dot-namespaced by feature, stable and machine-parseable
/// for the future sys_admin observability panel to filter/query on.
/// </summary>
public static class AuditActions
{
    public const string LoginSucceeded = "auth.login_succeeded";
    public const string LoginFailed = "auth.login_failed";
    public const string LogoutSucceeded = "auth.logout_succeeded";
    public const string RefreshTokenReuseDetected = "auth.refresh_token_reuse_detected";

    public const string UserCreated = "user.created";
    public const string UserDeactivated = "user.deactivated";
    public const string UserReactivated = "user.reactivated";
    public const string UserPasswordReset = "user.password_reset";
    public const string UserPasswordChanged = "user.password_changed";

    public const string SpecialtyCreated = "specialty.created";

    public const string MedicScheduleReplaced = "medic_schedule.replaced";
    public const string MedicSpecialtyReplaced = "medic_specialty.replaced";
    public const string MedicConsultingRoomNumberAssigned = "medic.consulting_room_number_assigned";

    public const string CorridorCreated = "corridor.created";
    public const string ConsultingRoomCreated = "consulting_room.created";
    public const string MedicCorridorAssignmentCreated = "medic_corridor_assignment.created";

    public const string PatientCreated = "patient.created";
    public const string PatientLookedUpByAdmin = "patient.looked_up_by_admin";
    public const string PatientLookupMissedByAdmin = "patient.lookup_missed_by_admin";

    public const string PatientAccessGranted = "patient_access.granted";
    public const string PatientAccessRevoked = "patient_access.revoked";

    public const string AppointmentBooked = "appointment.booked";
    public const string AppointmentCancelled = "appointment.cancelled";
    public const string AppointmentRescheduled = "appointment.rescheduled";

    public const string QueuePatientCalled = "queue.patient_called";
    public const string QueueAppointmentCompleted = "queue.appointment_completed";

    public const string ConsultationNoteCreated = "consultation_note.created";

    public const string PrescriptionCreated = "prescription.created";

    public const string PatientMedicalBackgroundEntryAdded = "patient_medical_background.added";
    public const string PatientMedicalBackgroundEntryDeactivated = "patient_medical_background.deactivated";

    public const string PatientAttachmentUploaded = "patient_attachment.uploaded";
}
