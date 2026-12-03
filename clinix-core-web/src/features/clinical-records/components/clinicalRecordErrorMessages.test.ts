import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'
import { UNKNOWN_ERROR_CODE } from '../../../shared/errors/errorCodes'
import { PATIENT_ACCESS_DENIED_CODE, PATIENT_NOT_FOUND_CODE } from '../services/clinicalRecordErrorCodes'
import { getPatientRecordSectionState } from './clinicalRecordErrorMessages'

/** Echoes the translation key back, so assertions read which message was chosen, not its wording. */
const echoKey = ((key: string) => key) as unknown as TFunction

const GENERIC_LIST_ERROR_MESSAGE = 'section-specific generic message'

describe('getPatientRecordSectionState', () => {
  describe('given the list loaded without error', () => {
    it('then it offers the create form and shows no list error', () => {
      // When
      const state = getPatientRecordSectionState(null, GENERIC_LIST_ERROR_MESSAGE, echoKey)

      // Then
      expect(state).toEqual({ canCreate: true, listErrorMessage: null })
    })
  })

  describe('given the backend denied access to this patient', () => {
    it('then it hides the create form and shows the access-denied message', () => {
      // When
      const state = getPatientRecordSectionState(
        { code: PATIENT_ACCESS_DENIED_CODE, message: 'Forbidden.', status: 403 },
        GENERIC_LIST_ERROR_MESSAGE,
        echoKey,
      )

      // Then
      expect(state).toEqual({ canCreate: false, listErrorMessage: 'clinicalRecords.errors.accessDenied' })
    })
  })

  describe('given the patient does not exist', () => {
    it('then it hides the create form and shows the patient-not-found message', () => {
      // When
      const state = getPatientRecordSectionState(
        { code: PATIENT_NOT_FOUND_CODE, message: 'Not found.', status: 404 },
        GENERIC_LIST_ERROR_MESSAGE,
        echoKey,
      )

      // Then
      expect(state).toEqual({ canCreate: false, listErrorMessage: 'clinicalRecords.errors.patientNotFound' })
    })
  })

  describe('given the list failed for any other reason', () => {
    it("then it keeps the create form and shows the section's own generic message", () => {
      // When
      const state = getPatientRecordSectionState(
        { code: UNKNOWN_ERROR_CODE, message: 'Boom.', status: 500 },
        GENERIC_LIST_ERROR_MESSAGE,
        echoKey,
      )

      // Then
      expect(state).toEqual({ canCreate: true, listErrorMessage: GENERIC_LIST_ERROR_MESSAGE })
    })
  })
})
