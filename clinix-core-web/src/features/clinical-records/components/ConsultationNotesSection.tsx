import { FilePlus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PaginationControls } from '../../../shared/components/PaginationControls'
import { useConsultationNoteList } from '../hooks/useConsultationNoteList'
import { ConsultationNoteListTable } from './ConsultationNoteListTable'
import { CreateConsultationNoteForm } from './CreateConsultationNoteForm'
import { PatientRecordSection } from './PatientRecordSection'

interface ConsultationNotesSectionProps {
  patientId: string
}

/** The "diagnósticos y notas de consulta" tab: this patient's notes, most recently created first,
 * and recording a new one. */
export function ConsultationNotesSection({ patientId }: ConsultationNotesSectionProps) {
  const { t } = useTranslation()
  const { notes, page, totalPages, isLoading, listError, setPage, refetchFromFirstPage } =
    useConsultationNoteList(patientId)

  return (
    <PatientRecordSection
      listTitle={t('clinicalRecords.consultationNotes.list.title')}
      createActionLabel={t('clinicalRecords.consultationNotes.create.openAction')}
      createActionIcon={FilePlus}
      createDialogTitle={t('clinicalRecords.consultationNotes.create.title')}
      createSuccessMessage={t('clinicalRecords.consultationNotes.create.success')}
      renderCreateForm={({ onCreated, onCancel }) => (
        <CreateConsultationNoteForm patientId={patientId} onCreated={onCreated} onCancel={onCancel} />
      )}
      onCreated={refetchFromFirstPage}
      listError={listError}
      genericListErrorMessage={t('clinicalRecords.consultationNotes.list.errors.generic')}
      list={
        <>
          <ConsultationNoteListTable notes={notes} isLoading={isLoading} />
          <PaginationControls page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      }
    />
  )
}
