import { HeartPulse } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PaginationControls } from '../../../shared/components/PaginationControls'
import { Checkbox } from '../../../shared/ui'
import { useMedicalBackgroundEntryList } from '../hooks/useMedicalBackgroundEntryList'
import { CreateMedicalBackgroundEntryForm } from './CreateMedicalBackgroundEntryForm'
import { MedicalBackgroundEntryListTable } from './MedicalBackgroundEntryListTable'
import { PatientRecordSection } from './PatientRecordSection'

interface MedicalBackgroundSectionProps {
  patientId: string
}

/** The "alergias y antecedentes" tab: this patient's entries, most recently created first, adding a
 * new one, plus the "show deactivated entries" toggle, defaulted off to match the backend's own
 * clinically-relevant active-only default. */
export function MedicalBackgroundSection({ patientId }: MedicalBackgroundSectionProps) {
  const { t } = useTranslation()
  const {
    entries,
    page,
    totalPages,
    isLoading,
    listError,
    includeInactive,
    setIncludeInactive,
    setPage,
    refetch,
    refetchFromFirstPage,
  } = useMedicalBackgroundEntryList(patientId)

  return (
    <PatientRecordSection
      listTitle={t('clinicalRecords.medicalBackground.list.title')}
      listHeaderControls={
        <Checkbox
          label={t('clinicalRecords.medicalBackground.list.includeInactiveLabel')}
          checked={includeInactive}
          onChange={(event) => setIncludeInactive(event.target.checked)}
          className="mr-2"
        />
      }
      createActionLabel={t('clinicalRecords.medicalBackground.create.openAction')}
      createActionIcon={HeartPulse}
      createDialogTitle={t('clinicalRecords.medicalBackground.create.title')}
      createSuccessMessage={t('clinicalRecords.medicalBackground.create.success')}
      renderCreateForm={({ onCreated, onCancel }) => (
        <CreateMedicalBackgroundEntryForm patientId={patientId} onCreated={onCreated} onCancel={onCancel} />
      )}
      onCreated={refetchFromFirstPage}
      listError={listError}
      genericListErrorMessage={t('clinicalRecords.medicalBackground.list.errors.generic')}
      list={
        <>
          <MedicalBackgroundEntryListTable
            patientId={patientId}
            entries={entries}
            isLoading={isLoading}
            onChanged={refetch}
          />
          <PaginationControls page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      }
    />
  )
}
