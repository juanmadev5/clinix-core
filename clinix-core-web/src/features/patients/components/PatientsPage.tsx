import { useTranslation } from 'react-i18next'
import { PaginationControls } from '../../../shared/components/PaginationControls'
import { usePatientList } from '../hooks/usePatientList'
import { CreatePatientForm } from './CreatePatientForm'
import { PatientListTable } from './PatientListTable'

/**
 * The patients-registry screen: registering a new patient's basic identification and browsing the
 * existing ones. Unlike `SpecialtiesPage`, the create form is always shown here - registering and
 * listing share the exact same flat role gate (see `patientAccessRules.ts`), already enforced by
 * this screen's route guard, so there's no finer-grained per-role decision left to make here.
 */
export function PatientsPage() {
  const { t } = useTranslation()
  const { patients, page, totalPages, isLoading, listError, setPage, refetch } = usePatientList()

  const handleCreated = () => {
    refetch()
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8 p-4 sm:p-6">
      <section className="flex flex-col gap-4">
        <div>
          <h1 className="text-xl font-semibold text-text">{t('patients.create.title')}</h1>
          <p className="mt-1 text-sm text-text-muted">{t('patients.create.subtitle')}</p>
        </div>
        <CreatePatientForm onCreated={handleCreated} />
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-semibold text-text">{t('patients.list.title')}</h2>
          <p className="mt-1 text-sm text-text-muted">{t('patients.list.subtitle')}</p>
        </div>

        {listError ? (
          <p className="text-sm text-danger" role="alert">
            {t('patients.list.errors.generic')}
          </p>
        ) : (
          <>
            <PatientListTable patients={patients} isLoading={isLoading} />
            <PaginationControls page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </section>
    </div>
  )
}
