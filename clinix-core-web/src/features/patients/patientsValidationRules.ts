/** Mirrors clinix-core-server's `CreatePatientRequestValidator` exactly, so the register-patient
 * form's Zod schema never accepts something the server would reject anyway. */
export const MAXIMUM_FULL_NAME_LENGTH = 200
export const MAXIMUM_DOCUMENT_ID_LENGTH = 50

/** Loose sanity check, not a full international phone-format validator - mirrors
 * `CreatePatientRequestValidator`'s own regex exactly: digits with an optional leading `+` and
 * optional spaces/hyphens/parentheses as separators, 7-20 characters total. */
export const PHONE_PATTERN = /^\+?[0-9 ()-]{7,20}$/

/** Mirrors `PatientListQueryValidator`: a `search` longer than this (after trimming) is rejected
 * with `VALIDATION_FAILED`, so the search box never lets one through. */
export const MAXIMUM_SEARCH_LENGTH = 100
