import { Pill } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PaginationControls } from '../../../shared/components/PaginationControls'
import { usePrescriptionList } from '../hooks/usePrescriptionList'
import { CreatePrescriptionForm } from './CreatePrescriptionForm'
import { PatientRecordSection } from './PatientRecordSection'
import { PrescriptionListTable } from './PrescriptionListTable'

interface PrescriptionsSectionProps {
  patientId: string
}

/** The "recetas" tab: this patient's prescriptions, most recently created first, and recording a
 * new one. */
export function PrescriptionsSection({ patientId }: PrescriptionsSectionProps) {
  const { t } = useTranslation()
  const { prescriptions, page, totalPages, isLoading, listError, setPage, refetchFromFirstPage } =
    usePrescriptionList(patientId)

  return (
    <PatientRecordSection
      listTitle={t('clinicalRecords.prescriptions.list.title')}
      createActionLabel={t('clinicalRecords.prescriptions.create.openAction')}
      createActionIcon={Pill}
      createDialogTitle={t('clinicalRecords.prescriptions.create.title')}
      createSuccessMessage={t('clinicalRecords.prescriptions.create.success')}
      renderCreateForm={({ onCreated, onCancel }) => (
        <CreatePrescriptionForm patientId={patientId} onCreated={onCreated} onCancel={onCancel} />
      )}
      onCreated={refetchFromFirstPage}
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
