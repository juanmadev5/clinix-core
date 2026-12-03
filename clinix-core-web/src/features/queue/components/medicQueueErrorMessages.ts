import type { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import {
  APPOINTMENT_NOT_FOUND_CODE,
  APPOINTMENT_NOT_IN_PROGRESS_CODE,
  MEDIC_ALREADY_ATTENDING_CODE,
  NO_APPOINTMENT_WAITING_CODE,
  QUEUE_ACTION_NOT_ALLOWED_CODE,
} from '../services/queueErrorCodes'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

const ACTION_ERROR_MESSAGE_KEYS: Record<string, string> = {
  [MEDIC_ALREADY_ATTENDING_CODE]: 'queue.medic.errors.alreadyAttending',
  [NO_APPOINTMENT_WAITING_CODE]: 'queue.medic.errors.noAppointmentWaiting',
  [APPOINTMENT_NOT_IN_PROGRESS_CODE]: 'queue.medic.errors.appointmentNotInProgress',
  [APPOINTMENT_NOT_FOUND_CODE]: 'queue.medic.errors.appointmentNotFound',
  [QUEUE_ACTION_NOT_ALLOWED_CODE]: 'queue.medic.errors.notAllowed',
}

/** The friendly message for a failed call-next/complete, by the backend's documented error code. */
export function getMedicQueueActionErrorMessage(error: AppError, t: TranslateFunction): string {
  return t(ACTION_ERROR_MESSAGE_KEYS[error.code] ?? 'queue.medic.errors.actionGeneric')
}

/** The friendly message for a failed queue load. */
export function getMedicQueueLoadErrorMessage(error: AppError, t: TranslateFunction): string {
  if (error.code === QUEUE_ACTION_NOT_ALLOWED_CODE) {
    return t('queue.medic.errors.notAllowed')
  }
  return t('queue.medic.errors.loadGeneric')
}
