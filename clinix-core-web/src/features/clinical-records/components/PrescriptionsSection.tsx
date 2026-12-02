import { useTranslation } from 'react-i18next'
import { PaginationControls } from '../../../shared/components/PaginationControls'
import { usePrescriptionList } from '../hooks/usePrescriptionList'
import { CreatePrescriptionForm } from './CreatePrescriptionForm'
import { PatientRecordSection } from './PatientRecordSection'
import { PrescriptionListTable } from './PrescriptionListTable'

interface PrescriptionsSectionProps {
  patientId: string
}

/** The "recetas" tab: recording a new prescription and browsing this patient's existing ones,
 * most recently created first. */
export function PrescriptionsSection({ patientId }: PrescriptionsSectionProps) {
  const { t } = useTranslation()
  const { prescriptions, page, totalPages, isLoading, listError, setPage, refetchFromFirstPage } =
    usePrescriptionList(patientId)

  return (
    <PatientRecordSection
      createTitle={t('clinicalRecords.prescriptions.create.title')}
      createForm={<CreatePrescriptionForm patientId={patientId} onCreated={refetchFromFirstPage} />}
      listTitle={t('clinicalRecords.prescriptions.list.title')}
      listError={listError}
      genericListErrorMessage={t('clinicalRecords.prescriptions.list.errors.generic')}
      list={
        <>
          <PrescriptionListTable prescriptions={prescriptions} isLoading={isLoading} />
          <PaginationControls page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      }
    />
  )
}
