import { useCallback } from 'react'
import type { AppError } from '../../../shared/errors/AppError'
import { clinicalRecordsService } from '../services'
import type { CreatePrescriptionInput, Prescription } from '../types/clinicalRecords.types'
import { usePatientRecordMutation } from './usePatientRecordMutation'

interface UseCreatePrescriptionResult {
  createPrescription: (input: CreatePrescriptionInput) => Promise<Prescription | null>
  isCreating: boolean
  createError: AppError | null
}

/** Records a prescription for one patient - `CreatePrescriptionForm` calls `createPrescription`
 * and reads `isCreating`/`createError`, never touching `ClinicalRecordsService` directly. */
export function useCreatePrescription(patientId: string): UseCreatePrescriptionResult {
  const request = useCallback(
    (input: CreatePrescriptionInput, accessToken: string) =>
      clinicalRecordsService.createPrescription(patientId, input, accessToken),
    [patientId],
  )
  const { mutate, isMutating, mutationError } = usePatientRecordMutation(request)
  return { createPrescription: mutate, isCreating: isMutating, createError: mutationError }
}
