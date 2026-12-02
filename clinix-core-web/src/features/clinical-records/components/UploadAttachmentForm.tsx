import { useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ACCEPTED_ATTACHMENT_CONTENT_TYPES,
  MAXIMUM_ATTACHMENT_FILE_SIZE_BYTES,
} from '../clinicalRecordValidationRules'
import { useUploadAttachment } from '../hooks/useUploadAttachment'
import type { Attachment } from '../types/clinicalRecords.types'
import { getClinicalRecordWriteErrorMessage } from './clinicalRecordErrorMessages'

type FileSelectionError = 'fileRequired' | 'fileEmpty' | 'fileTooLarge'

const BYTES_PER_MEGABYTE = 1024 * 1024
const MAXIMUM_ATTACHMENT_FILE_SIZE_MEGABYTES = MAXIMUM_ATTACHMENT_FILE_SIZE_BYTES / BYTES_PER_MEGABYTE

interface UploadAttachmentFormProps {
  patientId: string
  onUploaded: (attachment: Attachment) => void
}

/**
 * Uploads a new adjunto de estudio médico (lab result, imaging, etc.) as `multipart/form-data` -
 * append-only, there is no update/delete for this resource. Plain React state (not React Hook
 * Form) since the only field is a file picker with just "required", "non-empty" and maximum-size
 * rules, not worth a Zod schema of its own.
 */
export function UploadAttachmentForm({ patientId, onUploaded }: UploadAttachmentFormProps) {
  const { t } = useTranslation()
  const { uploadAttachment, isUploading, uploadError } = useUploadAttachment(patientId)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileSelectionError, setFileSelectionError] = useState<FileSelectionError | null>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // Captured before the `await` below - React clears `event.currentTarget` once this handler's
    // synchronous part returns, so reading it afterwards would throw.
    const form = event.currentTarget
    if (!selectedFile) {
      setFileSelectionError('fileRequired')
      return
    }
    if (selectedFile.size === 0) {
      setFileSelectionError('fileEmpty')
      return
    }
    if (selectedFile.size > MAXIMUM_ATTACHMENT_FILE_SIZE_BYTES) {
      setFileSelectionError('fileTooLarge')
      return
    }
    setFileSelectionError(null)
    const uploadedAttachment = await uploadAttachment(selectedFile)
    if (uploadedAttachment) {
      setSelectedFile(null)
      form.reset()
      onUploaded(uploadedAttachment)
    }
  }

  const errorMessage = (() => {
    if (fileSelectionError === 'fileRequired') {
      return t('clinicalRecords.attachments.upload.errors.fileRequired')
    }
    if (fileSelectionError === 'fileEmpty') {
      return t('clinicalRecords.attachments.upload.errors.fileEmpty')
    }
    if (fileSelectionError === 'fileTooLarge') {
      return t('clinicalRecords.attachments.upload.errors.fileTooLarge', {
        maximumSizeMegabytes: MAXIMUM_ATTACHMENT_FILE_SIZE_MEGABYTES,
      })
    }
    return getClinicalRecordWriteErrorMessage(uploadError, t)
  })()

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-1">
        <label htmlFor="attachmentFile" className="text-sm font-medium text-text">
          {t('clinicalRecords.attachments.upload.fileLabel')}
        </label>
        <input
          id="attachmentFile"
          type="file"
          accept={ACCEPTED_ATTACHMENT_CONTENT_TYPES}
          aria-describedby="attachmentFileHint"
          className="text-sm text-text"
          onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
        />
        <p id="attachmentFileHint" className="text-xs text-text-muted">
          {t('clinicalRecords.attachments.upload.fileHint', {
            maximumSizeMegabytes: MAXIMUM_ATTACHMENT_FILE_SIZE_MEGABYTES,
          })}
        </p>
      </div>

      {errorMessage && (
        <p className="text-sm text-danger" role="alert">
          {errorMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={isUploading}
        className="self-start rounded-md bg-primary px-4 py-2 font-medium text-on-accent transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isUploading ? t('clinicalRecords.attachments.upload.submitting') : t('clinicalRecords.attachments.upload.submit')}
      </button>
    </form>
  )
}
