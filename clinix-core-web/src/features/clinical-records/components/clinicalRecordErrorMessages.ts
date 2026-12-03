import type { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { PATIENT_ACCESS_DENIED_CODE, PATIENT_NOT_FOUND_CODE } from '../services/clinicalRecordErrorCodes'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

/** Every error code meaning the patient's record can't be reached at all - access denied (in
 * clinic mode a médico may legitimately lack access to a given patient) or the patient doesn't
 * exist - mapped to its message. Shared by every sub-resource's endpoints. */
const PATIENT_RECORD_UNAVAILABLE_MESSAGE_KEYS: Readonly<Record<string, string>> = {
  [PATIENT_ACCESS_DENIED_CODE]: 'clinicalRecords.errors.accessDenied',
  [PATIENT_NOT_FOUND_CODE]: 'clinicalRecords.errors.patientNotFound',
}

/** The shared message for an error that means the whole record is unreachable, or `null` for any
 * other error (or none). */
export function getPatientRecordUnavailableMessage(error: AppError | null, t: TranslateFunction): string | null {
  if (!error || !Object.hasOwn(PATIENT_RECORD_UNAVAILABLE_MESSAGE_KEYS, error.code)) {
    return null
  }
  return t(PATIENT_RECORD_UNAVAILABLE_MESSAGE_KEYS[error.code])
}

/** The top-level error message every historia clínica create/upload form shows for a rejected
 * write - every sub-resource's write endpoint shares the same access-denied/patient-not-found/
 * validation-failed codes, so this mapping lives in one place. */
export function getClinicalRecordWriteErrorMessage(error: AppError | null, t: TranslateFunction): string | null {
  if (!error) {
    return null
  }
  const recordUnavailableMessage = getPatientRecordUnavailableMessage(error, t)
  if (recordUnavailableMessage) {
    return recordUnavailableMessage
  }
  if (error.code === VALIDATION_FAILED_CODE) {
    return t('clinicalRecords.errors.validationFailed')
  }
  return t('clinicalRecords.errors.generic')
}

export interface PatientRecordSectionState {
  /** False while the record is unreachable - offering a write that can only fail the same way
   * would just be noise. */
  canCreate: boolean
  /** The shared record-unavailable message, otherwise that section's own generic one - `null` when
   * the list loaded fine. */
  listErrorMessage: string | null
}

/** The gating rule every historia clínica section applies to its own list result: whether to offer
 * the create/upload action, and which list error (if any) to show in place of the table. */
export function getPatientRecordSectionState(
  listError: AppError | null,
  genericListErrorMessage: string,
  t: TranslateFunction,
): PatientRecordSectionState {
  const recordUnavailableMessage = getPatientRecordUnavailableMessage(listError, t)
  let listErrorMessage = recordUnavailableMessage
  if (listError && !recordUnavailableMessage) {
    listErrorMessage = genericListErrorMessage
  }
  return {
    canCreate: recordUnavailableMessage === null,
    listErrorMessage,
  }
}
