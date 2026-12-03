import { Upload } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PaginationControls } from '../../../shared/components/PaginationControls'
import { useAttachmentList } from '../hooks/useAttachmentList'
import { AttachmentListTable } from './AttachmentListTable'
import { PatientRecordSection } from './PatientRecordSection'
import { UploadAttachmentForm } from './UploadAttachmentForm'

interface AttachmentsSectionProps {
  patientId: string
}

/** The "adjuntos de estudios médicos" tab: this patient's attachments, most recently created
 * first, and uploading a new one. */
export function AttachmentsSection({ patientId }: AttachmentsSectionProps) {
  const { t } = useTranslation()
  const { attachments, page, totalPages, isLoading, listError, setPage, refetchFromFirstPage } =
    useAttachmentList(patientId)

  return (
    <PatientRecordSection
      listTitle={t('clinicalRecords.attachments.list.title')}
      createActionLabel={t('clinicalRecords.attachments.upload.openAction')}
      createActionIcon={Upload}
      createDialogTitle={t('clinicalRecords.attachments.upload.title')}
      createSuccessMessage={t('clinicalRecords.attachments.upload.success')}
      renderCreateForm={({ onCreated, onCancel }) => (
        <UploadAttachmentForm patientId={patientId} onUploaded={onCreated} onCancel={onCancel} />
      )}
      onCreated={refetchFromFirstPage}
      listError={listError}
      genericListErrorMessage={t('clinicalRecords.attachments.list.errors.generic')}
      list={
        <>
          <AttachmentListTable patientId={patientId} attachments={attachments} isLoading={isLoading} />
          <PaginationControls page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      }
    />
  )
}
