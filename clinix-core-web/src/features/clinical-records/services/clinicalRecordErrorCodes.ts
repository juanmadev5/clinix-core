/** clinix-core-server's documented error codes for the historia clínica endpoints - see
 * `ConsultationNotesController`/`PrescriptionsController`/`PatientMedicalBackgroundController`/
 * `PatientAttachmentsController` and their respective exception handlers for where each one is
 * raised - plus the one client-side-only code this feature raises itself, marked as such below. */

/** 403 - `IPatientAccessGuard` denies access to this exact patient for the acting médico/special,
 * checked before resolving the patient so an unauthorized caller can't distinguish "denied" from
 * "patient doesn't exist" by response. Shared by every historia clínica endpoint. */
export const PATIENT_ACCESS_DENIED_CODE = 'PATIENT_ACCESS_DENIED'

/** 404 - `patientId` doesn't resolve to an existing patient. Shared by every historia clínica
 * endpoint. */
export const PATIENT_NOT_FOUND_CODE = 'PATIENT_NOT_FOUND'

/** 404 - `PUT .../medical-background/{entryId}/deactivate` when `entryId` doesn't exist, or
 * resolves to one belonging to a different patient. */
export const MEDICAL_BACKGROUND_ENTRY_NOT_FOUND_CODE = 'PATIENT_MEDICAL_BACKGROUND_ENTRY_NOT_FOUND'

/** 409 - `PUT .../medical-background/{entryId}/deactivate` when the entry is already inactive - a
 * conflict with the resource's current state, not a malformed request. */
export const MEDICAL_BACKGROUND_ENTRY_ALREADY_DEACTIVATED_CODE = 'PATIENT_MEDICAL_BACKGROUND_ENTRY_ALREADY_DEACTIVATED'

/** 404 - `GET .../attachments/{attachmentId}/download-url` when `attachmentId` doesn't exist, or
 * resolves to one belonging to a different patient. */
export const ATTACHMENT_NOT_FOUND_CODE = 'PATIENT_ATTACHMENT_NOT_FOUND'

/** Raised client-side only, never by the server - the browser refused to open the attachment's
 * download tab at all (`window.open` returned `null`, i.e. a popup blocker), so no download-url
 * request was ever made. */
export const ATTACHMENT_DOWNLOAD_POPUP_BLOCKED_CODE = 'ATTACHMENT_DOWNLOAD_POPUP_BLOCKED'

/** Raised client-side only, never by the server - the resolved download URL isn't `https:` (or
 * isn't a parseable URL at all), so the download tab is closed instead of being navigated to it. */
export const ATTACHMENT_DOWNLOAD_URL_REJECTED_CODE = 'ATTACHMENT_DOWNLOAD_URL_REJECTED'
