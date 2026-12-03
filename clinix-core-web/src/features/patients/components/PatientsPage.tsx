import { useState } from 'react'
import { Search, UserPlus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PaginationControls } from '../../../shared/components/PaginationControls'
import {
  Button,
  Dialog,
  Field,
  InlineAlert,
  PageContainer,
  PageHeader,
  Panel,
  PanelBody,
  TextInput,
  useShowToast,
} from '../../../shared/ui'
import { usePatientList } from '../hooks/usePatientList'
import { MAXIMUM_SEARCH_LENGTH } from '../patientsValidationRules'
import type { Patient } from '../types/patients.types'
import { CreatePatientForm } from './CreatePatientForm'
import { PatientListTable } from './PatientListTable'

/**
 * The patients-registry screen: browsing the registered patients and registering a new one from a
 * dialog. Unlike `SpecialtiesPage`, the create action is always offered here - registering and
 * listing share the exact same flat role gate (see `patientAccessRules.ts`), already enforced by
 * this screen's route guard, so there's no finer-grained per-role decision left to make here. The
 * search box narrows the list by name or document id as the user types.
 */
export function PatientsPage() {
  const { t } = useTranslation()
  const showToast = useShowToast()
  const { patients, page, totalPages, isLoading, listError, searchText, appliedSearch, setSearchText, setPage, refetch } =
    usePatientList()
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)

  const handleCreated = (patient: Patient) => {
    setIsCreateDialogOpen(false)
    showToast(t('patients.create.success', { fullName: patient.fullName }))
    refetch()
  }

  const createAction = (
    <Button variant="primary" icon={UserPlus} onClick={() => setIsCreateDialogOpen(true)}>
      {t('patients.list.newPatient')}
    </Button>
  )

  return (
    <PageContainer>
      <PageHeader title={t('patients.list.title')} description={t('patients.list.subtitle')} actions={createAction} />

      <Panel
        isFlush
        toolbar={
          <Field label={t('patients.list.search.label')} isLabelHidden className="sm:max-w-md">
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted"
              />
              <TextInput
                type="search"
                value={searchText}
                maxLength={MAXIMUM_SEARCH_LENGTH}
                placeholder={t('patients.list.search.placeholder')}
                onChange={(event) => setSearchText(event.target.value)}
                className="w-full pl-9"
              />
            </div>
          </Field>
        }
      >
        {listError && (
          <PanelBody>
            <InlineAlert>{t('patients.list.errors.generic')}</InlineAlert>
          </PanelBody>
        )}
        {!listError && (
          <>
            <PatientListTable
              patients={patients}
              isLoading={isLoading}
              emptyStateAction={createAction}
              appliedSearch={appliedSearch.trim()}
            />
            <PaginationControls page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </Panel>

      <Dialog
        isOpen={isCreateDialogOpen}
        onClose={() => setIsCreateDialogOpen(false)}
        title={t('patients.create.title')}
        description={t('patients.create.subtitle')}
      >
        <CreatePatientForm onCreated={handleCreated} onCancel={() => setIsCreateDialogOpen(false)} />
      </Dialog>
    </PageContainer>
  )
}
