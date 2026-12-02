import { useTranslation } from 'react-i18next'
import { PaginationControls } from '../../../shared/components/PaginationControls'
import { useConsultationNoteList } from '../hooks/useConsultationNoteList'
import { ConsultationNoteListTable } from './ConsultationNoteListTable'
import { CreateConsultationNoteForm } from './CreateConsultationNoteForm'
import { PatientRecordSection } from './PatientRecordSection'

interface ConsultationNotesSectionProps {
  patientId: string
}

/** The "diagnósticos y notas de consulta" tab: recording a new note and browsing this patient's
 * existing ones, most recently created first. */
export function ConsultationNotesSection({ patientId }: ConsultationNotesSectionProps) {
  const { t } = useTranslation()
  const { notes, page, totalPages, isLoading, listError, setPage, refetchFromFirstPage } =
    useConsultationNoteList(patientId)

  return (
    <PatientRecordSection
      createTitle={t('clinicalRecords.consultationNotes.create.title')}
      createForm={<CreateConsultationNoteForm patientId={patientId} onCreated={refetchFromFirstPage} />}
      listTitle={t('clinicalRecords.consultationNotes.list.title')}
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
