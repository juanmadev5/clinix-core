/** Mirrors clinix-core-server's documented input rules for historia clínica (each sub-resource's
 * length limits, the patient id's format), so the client never builds a request the server would
 * reject anyway. */

/** `ConsultationNotesController`'s `content` limit - generous headroom for a full consultation
 * narrative. */
export const MAXIMUM_CONSULTATION_NOTE_CONTENT_LENGTH = 10000

/** `PrescriptionsController`'s limit, shared by `medication`/`dosage`/`duration_description` -
 * short structured-ish fields, far below a consultation note's free-text allowance. */
export const MAXIMUM_PRESCRIPTION_FIELD_LENGTH = 200

/** `PatientMedicalBackgroundController`'s `description` limit - more room than a prescription's
 * structured fields, far short of a consultation note's narrative allowance. */
export const MAXIMUM_MEDICAL_BACKGROUND_DESCRIPTION_LENGTH = 500

/** `UploadPatientAttachmentRequestValidator`'s closed content-type allow-list, in the
 * comma-separated form a file input's `accept` attribute takes - narrows the file picker to it up
 * front, so the user isn't offered a file the server would only reject. The
 * `attachments.upload.fileHint` locale text (JPEG, PNG, PDF) must change along with this list. */
export const ACCEPTED_ATTACHMENT_CONTENT_TYPES = 'image/jpeg,image/png,application/pdf'

/** `UploadPatientAttachmentRequestValidator`'s upper bound on an attachment's size (inclusive) -
 * 10 MiB. */
export const MAXIMUM_ATTACHMENT_FILE_SIZE_BYTES = 10 * 1024 * 1024

/** A patient id is always a canonical UUID (the backend's `Guid`) - anything else read from the
 * URL is rejected before a single request is built from it. */
const PATIENT_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isValidPatientId(patientId: string | undefined): patientId is string {
  return patientId !== undefined && PATIENT_ID_PATTERN.test(patientId)
}
