import { useCallback, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { clinicalRecordsService } from '../services'
import {
  ATTACHMENT_DOWNLOAD_POPUP_BLOCKED_CODE,
  ATTACHMENT_DOWNLOAD_URL_REJECTED_CODE,
} from '../services/clinicalRecordErrorCodes'

const NEW_TAB_TARGET = '_blank'
const SECURE_DOWNLOAD_PROTOCOL = 'https:'

/** Raised client-side when the browser refused to open the download tab at all (a popup blocker),
 * so the table can tell the user to allow popups rather than suggesting a plain retry. */
const DOWNLOAD_WINDOW_BLOCKED_ERROR: AppError = {
  code: ATTACHMENT_DOWNLOAD_POPUP_BLOCKED_CODE,
  message: 'The browser blocked opening the download tab.',
  status: 0,
}

/** Raised client-side when the resolved download URL isn't a plain `https:` URL - a presigned S3
 * URL always is, so anything else (`javascript:`, `data:`, plain `http:`) is never navigated to. */
const DOWNLOAD_URL_REJECTED_ERROR: AppError = {
  code: ATTACHMENT_DOWNLOAD_URL_REJECTED_CODE,
  message: 'The resolved download URL is not a secure https URL.',
  status: 0,
}

function isSecureDownloadUrl(downloadUrl: string): boolean {
  try {
    return new URL(downloadUrl).protocol === SECURE_DOWNLOAD_PROTOCOL
  } catch {
    return false
  }
}

interface UseAttachmentDownloadResult {
  /** Resolves a fresh presigned S3 URL for the given attachment and opens it in a new tab - the
   * file bytes themselves are never fetched/proxied by this app, per
   * `PatientAttachmentsController`'s own documented download-url contract. Must be called
   * directly from a click handler, see the hook's own doc comment. */
  downloadAttachment: (attachmentId: string) => Promise<void>
  /** The id of the attachment whose download URL is currently being resolved, so only that row
   * shows a busy state - `null` when no download is in flight. */
  resolvingAttachmentId: string | null
  downloadError: AppError | null
}

/**
 * Wraps the attachment download-url call behind one hook: `AttachmentListTable` calls
 * `downloadAttachment` and reads `resolvingAttachmentId`/`downloadError`, never touching
 * `ClinicalRecordsService` directly.
 *
 * The new tab is opened synchronously, before the `await`, while the click's own user activation
 * is still valid - browsers like Safari block a `window.open` issued after an `await`. It starts
 * blank and is only navigated to the presigned URL once that resolves (or closed again on
 * failure). `opener` is cleared by hand since passing `noopener` to `window.open` makes it return
 * `null`, which would leave nothing to navigate.
 */
export function useAttachmentDownload(patientId: string): UseAttachmentDownloadResult {
  const { accessToken } = useAuth()
  const [resolvingAttachmentId, setResolvingAttachmentId] = useState<string | null>(null)
  const [downloadError, setDownloadError] = useState<AppError | null>(null)

  const downloadAttachment = useCallback(
    async (attachmentId: string): Promise<void> => {
      if (!accessToken) {
        return
      }
      setDownloadError(null)
      const downloadWindow = window.open('', NEW_TAB_TARGET)
      if (!downloadWindow) {
        setDownloadError(DOWNLOAD_WINDOW_BLOCKED_ERROR)
        return
      }
      downloadWindow.opener = null
      setResolvingAttachmentId(attachmentId)
      try {
        const { downloadUrl } = await clinicalRecordsService.getAttachmentDownloadUrl(
          patientId,
          attachmentId,
          accessToken,
        )
        if (!isSecureDownloadUrl(downloadUrl)) {
          downloadWindow.close()
          setDownloadError(DOWNLOAD_URL_REJECTED_ERROR)
          return
        }
        downloadWindow.location.href = downloadUrl
      } catch (error) {
        downloadWindow.close()
        setDownloadError(toAppError(error))
      } finally {
        setResolvingAttachmentId(null)
      }
    },
    [accessToken, patientId],
  )

  return { downloadAttachment, resolvingAttachmentId, downloadError }
}
