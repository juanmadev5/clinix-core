import { useTranslation } from 'react-i18next'
import { formatDateTime } from '../../../shared/utils/dates'
import { useAttachmentDownload } from '../hooks/useAttachmentDownload'
import {
  ATTACHMENT_DOWNLOAD_POPUP_BLOCKED_CODE,
  ATTACHMENT_NOT_FOUND_CODE,
} from '../services/clinicalRecordErrorCodes'
import type { Attachment } from '../types/clinicalRecords.types'

interface AttachmentListTableProps {
  patientId: string
  attachments: Attachment[]
  isLoading: boolean
}

/** The patient's uploaded attachments, most recently created first - a flat-bordered table, not a
 * card kit. "Download" resolves a fresh presigned S3 URL and opens it directly - this app never
 * fetches/proxies the file bytes itself. No other row action: this resource is append-only. */
export function AttachmentListTable({ patientId, attachments, isLoading }: AttachmentListTableProps) {
  const { t, i18n } = useTranslation()
  const { downloadAttachment, resolvingAttachmentId, downloadError } = useAttachmentDownload(patientId)

  if (isLoading) {
    return <p className="text-sm text-text-muted">{t('clinicalRecords.attachments.list.loading')}</p>
  }

  if (attachments.length === 0) {
    return <p className="text-sm text-text-muted">{t('clinicalRecords.attachments.list.empty')}</p>
  }

  const downloadErrorMessage = (() => {
    if (!downloadError) {
      return null
    }
    if (downloadError.code === ATTACHMENT_NOT_FOUND_CODE) {
      return t('clinicalRecords.attachments.list.errors.attachmentNotFound')
    }
    if (downloadError.code === ATTACHMENT_DOWNLOAD_POPUP_BLOCKED_CODE) {
      return t('clinicalRecords.attachments.list.errors.popupBlocked')
    }
    return t('clinicalRecords.attachments.list.errors.downloadFailed')
  })()

  return (
    <div className="flex flex-col gap-3">
      {downloadErrorMessage && (
        <p className="text-sm text-danger" role="alert">
          {downloadErrorMessage}
        </p>
      )}
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-background text-text-muted">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">
                {t('clinicalRecords.attachments.list.columns.fileName')}
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                {t('clinicalRecords.attachments.list.columns.contentType')}
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                {t('clinicalRecords.attachments.list.columns.date')}
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                {t('clinicalRecords.attachments.list.columns.actions')}
              </th>
            </tr>
          </thead>
          <tbody>
            {attachments.map((attachment) => (
              <tr key={attachment.id} className="border-t border-border">
                <td className="whitespace-nowrap px-3 py-2 text-text">{attachment.fileName}</td>
                <td className="whitespace-nowrap px-3 py-2 text-text">{attachment.contentType}</td>
                <td className="whitespace-nowrap px-3 py-2 text-text">
                  {formatDateTime(attachment.createdAt, i18n.language)}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-text">
                  <button
                    type="button"
                    disabled={resolvingAttachmentId !== null}
                    onClick={() => downloadAttachment(attachment.id)}
                    className="rounded-md border border-border px-2 py-1 text-xs font-medium text-text transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {resolvingAttachmentId === attachment.id
                      ? t('clinicalRecords.attachments.list.downloading')
                      : t('clinicalRecords.attachments.list.download')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
