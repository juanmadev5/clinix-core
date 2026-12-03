import { useCallback } from 'react'
import type { AppError } from '../../../shared/errors/AppError'
import { clinicalRecordsService } from '../services'
import type { CreateMedicalBackgroundEntryInput, MedicalBackgroundEntry } from '../types/clinicalRecords.types'
import { usePatientRecordMutation } from './usePatientRecordMutation'

interface UseCreateMedicalBackgroundEntryResult {
  createEntry: (input: CreateMedicalBackgroundEntryInput) => Promise<MedicalBackgroundEntry | null>
  isCreating: boolean
  createError: AppError | null
}

/** Adds an allergy/medical-history entry for one patient - `CreateMedicalBackgroundEntryForm`
 * calls `createEntry` and reads `isCreating`/`createError`, never touching
 * `ClinicalRecordsService` directly. */
export function useCreateMedicalBackgroundEntry(patientId: string): UseCreateMedicalBackgroundEntryResult {
  const request = useCallback(
    (input: CreateMedicalBackgroundEntryInput, accessToken: string) =>
      clinicalRecordsService.createMedicalBackgroundEntry(patientId, input, accessToken),
    [patientId],
  )
  const { mutate, isMutating, mutationError } = usePatientRecordMutation(request)
  return { createEntry: mutate, isCreating: isMutating, createError: mutationError }
}
