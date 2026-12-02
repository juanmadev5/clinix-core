import { useTranslation } from 'react-i18next'
import { PaginationControls } from '../../../shared/components/PaginationControls'
import { useMedicalBackgroundEntryList } from '../hooks/useMedicalBackgroundEntryList'
import { CreateMedicalBackgroundEntryForm } from './CreateMedicalBackgroundEntryForm'
import { MedicalBackgroundEntryListTable } from './MedicalBackgroundEntryListTable'
import { PatientRecordSection } from './PatientRecordSection'

interface MedicalBackgroundSectionProps {
  patientId: string
}

/** The "alergias y antecedentes" tab: adding a new entry and browsing this patient's existing
 * ones, most recently created first - plus the "show deactivated entries" toggle, defaulted off
 * to match the backend's own clinically-relevant active-only default. */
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
      createTitle={t('clinicalRecords.medicalBackground.create.title')}
      createForm={<CreateMedicalBackgroundEntryForm patientId={patientId} onCreated={refetchFromFirstPage} />}
      listTitle={t('clinicalRecords.medicalBackground.list.title')}
      listHeaderControls={
        <label className="flex items-center gap-2 text-sm font-medium text-text">
          <input
            type="checkbox"
            checked={includeInactive}
            onChange={(event) => setIncludeInactive(event.target.checked)}
          />
          {t('clinicalRecords.medicalBackground.list.includeInactiveLabel')}
        </label>
      }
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
