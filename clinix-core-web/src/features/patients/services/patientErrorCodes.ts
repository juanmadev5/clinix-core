/** clinix-core-server's 409 error code for `POST /api/v1/patients` when the submitted
 * `document_id` is already registered - deduplicated case-insensitively, so two reception staff
 * transcribing the same document with different casing still collide. */
export const PATIENT_DOCUMENT_ID_ALREADY_REGISTERED_CODE = 'PATIENT_DOCUMENT_ID_ALREADY_REGISTERED'

/** clinix-core-server's 404 error code for `GET /api/v1/patients/{patient_id}` when no patient
 * has that id. */
export const PATIENT_NOT_FOUND_CODE = 'PATIENT_NOT_FOUND'
