import { useCallback } from 'react'
import type { AppError } from '../../../shared/errors/AppError'
import { clinicalRecordsService } from '../services'
import type { Attachment } from '../types/clinicalRecords.types'
import { usePatientRecordMutation } from './usePatientRecordMutation'

interface UseUploadAttachmentResult {
  uploadAttachment: (file: File) => Promise<Attachment | null>
  isUploading: boolean
  uploadError: AppError | null
}

/** Uploads an attachment for one patient - `UploadAttachmentForm` calls `uploadAttachment` and
 * reads `isUploading`/`uploadError`, never touching `ClinicalRecordsService` directly. The input
 * is a native `File` rather than a form-collected view model, since there's no other field to
 * map. */
export function useUploadAttachment(patientId: string): UseUploadAttachmentResult {
  const request = useCallback(
    (file: File, accessToken: string) => clinicalRecordsService.uploadAttachment(patientId, file, accessToken),
    [patientId],
  )
  const { mutate, isMutating, mutationError } = usePatientRecordMutation(request)
  return { uploadAttachment: mutate, isUploading: isMutating, uploadError: mutationError }
}
