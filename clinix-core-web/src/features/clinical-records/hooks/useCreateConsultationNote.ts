import { useCallback } from 'react'
import type { AppError } from '../../../shared/errors/AppError'
import { clinicalRecordsService } from '../services'
import type { ConsultationNote, CreateConsultationNoteInput } from '../types/clinicalRecords.types'
import { usePatientRecordMutation } from './usePatientRecordMutation'

interface UseCreateConsultationNoteResult {
  createNote: (input: CreateConsultationNoteInput) => Promise<ConsultationNote | null>
  isCreating: boolean
  createError: AppError | null
}

/** Records a consultation note for one patient - `CreateConsultationNoteForm` calls `createNote`
 * and reads `isCreating`/`createError`, never touching `ClinicalRecordsService` directly. */
export function useCreateConsultationNote(patientId: string): UseCreateConsultationNoteResult {
  const request = useCallback(
    (input: CreateConsultationNoteInput, accessToken: string) =>
      clinicalRecordsService.createConsultationNote(patientId, input, accessToken),
    [patientId],
  )
  const { mutate, isMutating, mutationError } = usePatientRecordMutation(request)
  return { createNote: mutate, isCreating: isMutating, createError: mutationError }
}
