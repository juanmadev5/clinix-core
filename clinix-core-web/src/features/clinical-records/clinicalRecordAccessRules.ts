import type { Role } from '../auth/types/auth.types'

/**
 * Mirrors `ConsultationNotesController`/`PrescriptionsController`/
 * `PatientMedicalBackgroundController`/`PatientAttachmentsController`'s shared controller-level
 * role gate (`[Authorize(Roles = "Medic,Special")]`) for historia clínica - the real, per-patient
 * access decision still happens server-side via `IPatientAccessGuard`, but this narrower set (no
 * `Reception`, unlike `PATIENT_ACCESS_ROLES`) is what drives this feature's own route guard:
 * `sys_admin`/`admin`/`reception`/`display` never see clinical data, so they must never even
 * reach this screen.
 */
export const CLINICAL_RECORD_ACCESS_ROLES: readonly Role[] = ['Medic', 'Special']
