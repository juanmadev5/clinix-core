namespace ClinixCore.Domain.Auditing;

/// <summary>
/// Every <see cref="AuditEvent.TargetType"/> string this project emits, as named constants rather
/// than a literal repeated at each call site - a short, stable identifier of which kind of entity
/// an audited action's <see cref="AuditEvent.TargetId"/> refers to.
/// </summary>
public static class AuditTargetTypes
{
    public const string User = "user";
    public const string Specialty = "specialty";
    public const string Medic = "medic";
    public const string Patient = "patient";
    public const string PatientAccessGrant = "patient_access_grant";
    public const string Appointment = "appointment";
    public const string ConsultationNote = "consultation_note";
    public const string Prescription = "prescription";
    public const string PatientMedicalBackgroundEntry = "patient_medical_background_entry";
    public const string PatientAttachment = "patient_attachment";
    public const string Corridor = "corridor";
    public const string ConsultingRoom = "consulting_room";
    public const string MedicCorridorAssignment = "medic_corridor_assignment";
}
