import type { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { PATIENT_ACCESS_DENIED_CODE, PATIENT_NOT_FOUND_CODE } from '../services/clinicalRecordErrorCodes'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

/** True when the backend's per-patient access guard denied this médico/special access to the
 * patient - in clinic mode a médico may legitimately lack access to a given patient, so every
 * section treats this as a distinct state rather than a generic failure. */
export function isPatientAccessDeniedError(error: AppError | null): boolean {
  return error?.code === PATIENT_ACCESS_DENIED_CODE
}

/** The top-level error message every historia clínica create/upload form shows for a rejected
 * write - every sub-resource's write endpoint shares the same access-denied/patient-not-found/
 * validation-failed codes, so this mapping lives in one place. */
export function getClinicalRecordWriteErrorMessage(error: AppError | null, t: TranslateFunction): string | null {
  if (!error) {
    return null
  }
  if (isPatientAccessDeniedError(error)) {
    return t('clinicalRecords.errors.accessDenied')
  }
  if (error.code === PATIENT_NOT_FOUND_CODE) {
    return t('clinicalRecords.errors.patientNotFound')
  }
  if (error.code === VALIDATION_FAILED_CODE) {
    return t('clinicalRecords.errors.validationFailed')
  }
  return t('clinicalRecords.errors.generic')
}

/** True when the patient's record can't be reached at all - access denied, or the patient doesn't
 * exist - so a section hides its create/upload form instead of offering a write that can only
 * fail the same way. */
export function isPatientRecordUnavailableError(error: AppError | null): boolean {
  return isPatientAccessDeniedError(error) || error?.code === PATIENT_NOT_FOUND_CODE
}

/** The message a section shows when its list call fails: the shared access-denied/patient-not-found
 * message when the record itself is unreachable, otherwise that section's own `genericMessage`. */
export function getClinicalRecordListErrorMessage(
  error: AppError | null,
  genericMessage: string,
  t: TranslateFunction,
): string | null {
  if (!error) {
    return null
  }
  if (isPatientAccessDeniedError(error)) {
    return t('clinicalRecords.errors.accessDenied')
  }
  if (error.code === PATIENT_NOT_FOUND_CODE) {
    return t('clinicalRecords.errors.patientNotFound')
  }
  return genericMessage
}

export interface PatientRecordSectionState {
  /** False while the record is unreachable (see `isPatientRecordUnavailableError`). */
  canCreate: boolean
  listErrorMessage: string | null
}

/** The gating rule every historia clínica section applies to its own list result: whether to offer
 * the create/upload form, and which list error (if any) to show in place of the table. */
export function getPatientRecordSectionState(
  listError: AppError | null,
  genericListErrorMessage: string,
  t: TranslateFunction,
): PatientRecordSectionState {
  return {
    canCreate: !isPatientRecordUnavailableError(listError),
    listErrorMessage: getClinicalRecordListErrorMessage(listError, genericListErrorMessage, t),
  }
}
