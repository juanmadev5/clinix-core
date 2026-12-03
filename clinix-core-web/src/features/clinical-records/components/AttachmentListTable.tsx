import { Download, Paperclip } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import {
  Button,
  EmptyState,
  InlineAlert,
  PanelBody,
  Table,
  TableSkeleton,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from '../../../shared/ui'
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

type TranslateFunction = ReturnType<typeof useTranslation>['t']

const ATTACHMENT_COLUMN_COUNT = 4

function getDownloadErrorMessage(downloadError: AppError | null, t: TranslateFunction): string | null {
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
}

/** The patient's uploaded attachments, most recently created first - collapses into stacked cards
 * on phones. "Download" resolves a fresh presigned S3 URL and opens it directly - this app never
 * fetches/proxies the file bytes itself. No other row action: this resource is append-only. */
export function AttachmentListTable({ patientId, attachments, isLoading }: AttachmentListTableProps) {
  const { t, i18n } = useTranslation()
  const { downloadAttachment, resolvingAttachmentId, downloadError } = useAttachmentDownload(patientId)

  if (isLoading) {
    return <TableSkeleton label={t('clinicalRecords.attachments.list.loading')} columnCount={ATTACHMENT_COLUMN_COUNT} />
  }

  if (attachments.length === 0) {
    return <EmptyState icon={Paperclip} title={t('clinicalRecords.attachments.list.empty')} />
  }

  const downloadErrorMessage = getDownloadErrorMessage(downloadError, t)

  return (
    <>
      {downloadErrorMessage && (
        <PanelBody>
          <InlineAlert>{downloadErrorMessage}</InlineAlert>
        </PanelBody>
      )}
      <Table isStackedOnMobile>
        <THead>
          <tr>
            <TH>{t('clinicalRecords.attachments.list.columns.fileName')}</TH>
            <TH>{t('clinicalRecords.attachments.list.columns.contentType')}</TH>
            <TH>{t('clinicalRecords.attachments.list.columns.date')}</TH>
            <TH isLabelHidden align="end">
              {t('clinicalRecords.attachments.list.columns.actions')}
            </TH>
          </tr>
        </THead>
        <TBody>
          {attachments.map((attachment) => (
            <TR key={attachment.id}>
              <TD label={t('clinicalRecords.attachments.list.columns.fileName')} isFullWidthOnMobile isWrapping>
                <span className="font-medium break-all">{attachment.fileName}</span>
              </TD>
              <TD label={t('clinicalRecords.attachments.list.columns.contentType')}>
                <span className="font-mono text-xs text-text-muted">{attachment.contentType}</span>
              </TD>
              <TD label={t('clinicalRecords.attachments.list.columns.date')}>
                <span className="text-text-muted">{formatDateTime(attachment.createdAt, i18n.language)}</span>
              </TD>
              <TD isFullWidthOnMobile align="end">
                <Button
                  size="sm"
                  icon={Download}
                  disabled={resolvingAttachmentId !== null}
                  isLoading={resolvingAttachmentId === attachment.id}
                  loadingLabel={t('clinicalRecords.attachments.list.downloading')}
                  onClick={() => downloadAttachment(attachment.id)}
                >
                  {t('clinicalRecords.attachments.list.download')}
                </Button>
              </TD>
            </TR>
          ))}
        </TBody>
      </Table>
    </>
  )
}
