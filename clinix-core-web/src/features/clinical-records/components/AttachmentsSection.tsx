import { useTranslation } from 'react-i18next'
import { PaginationControls } from '../../../shared/components/PaginationControls'
import { useAttachmentList } from '../hooks/useAttachmentList'
import { AttachmentListTable } from './AttachmentListTable'
import { PatientRecordSection } from './PatientRecordSection'
import { UploadAttachmentForm } from './UploadAttachmentForm'

interface AttachmentsSectionProps {
  patientId: string
}

/** The "adjuntos de estudios médicos" tab: uploading a new attachment and browsing this patient's
 * existing ones, most recently created first. */
export function AttachmentsSection({ patientId }: AttachmentsSectionProps) {
  const { t } = useTranslation()
  const { attachments, page, totalPages, isLoading, listError, setPage, refetchFromFirstPage } =
    useAttachmentList(patientId)

  return (
    <PatientRecordSection
      createTitle={t('clinicalRecords.attachments.upload.title')}
      createForm={<UploadAttachmentForm patientId={patientId} onUploaded={refetchFromFirstPage} />}
      listTitle={t('clinicalRecords.attachments.list.title')}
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
