import { useState } from 'react'
import type { FormEvent } from 'react'
import { Upload } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, Field, FileInput, FormActions, InlineAlert } from '../../../shared/ui'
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

type TranslateFunction = ReturnType<typeof useTranslation>['t']

function getFileSelectionErrorMessage(
  fileSelectionError: FileSelectionError | null,
  t: TranslateFunction,
): string | null {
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
  return null
}

interface UploadAttachmentFormProps {
  patientId: string
  onUploaded: (attachment: Attachment) => void
  /** When given, offers a "Cancel" button next to submit (e.g. to close the dialog it's in). */
  onCancel?: () => void
}

/**
 * Uploads a new adjunto de estudio médico (lab result, imaging, etc.) as `multipart/form-data` -
 * append-only, there is no update/delete for this resource. Plain React state (not React Hook
 * Form) since the only field is a file picker with just "required", "non-empty" and maximum-size
 * rules, not worth a Zod schema of its own.
 */
export function UploadAttachmentForm({ patientId, onUploaded, onCancel }: UploadAttachmentFormProps) {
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

  const fileSelectionErrorMessage = getFileSelectionErrorMessage(fileSelectionError, t)
  const uploadErrorMessage = getClinicalRecordWriteErrorMessage(uploadError, t)

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
      <Field
        label={t('clinicalRecords.attachments.upload.fileLabel')}
        hint={t('clinicalRecords.attachments.upload.fileHint', {
          maximumSizeMegabytes: MAXIMUM_ATTACHMENT_FILE_SIZE_MEGABYTES,
        })}
        error={fileSelectionErrorMessage ?? undefined}
      >
        <FileInput
          accept={ACCEPTED_ATTACHMENT_CONTENT_TYPES}
          onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
        />
      </Field>

      {!fileSelectionErrorMessage && uploadErrorMessage && <InlineAlert>{uploadErrorMessage}</InlineAlert>}

      <FormActions>
        {onCancel && <Button onClick={onCancel}>{t('common.cancel')}</Button>}
        <Button
          type="submit"
          variant="primary"
          icon={Upload}
          isLoading={isUploading}
          loadingLabel={t('clinicalRecords.attachments.upload.submitting')}
        >
          {t('clinicalRecords.attachments.upload.submit')}
        </Button>
      </FormActions>
    </form>
  )
}
