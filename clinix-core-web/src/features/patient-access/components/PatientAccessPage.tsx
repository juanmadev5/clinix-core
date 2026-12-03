import { UserRound, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, InlineAlert, PageContainer, PageHeader, Panel } from '../../../shared/ui'
import { usePatientLookup } from '../hooks/usePatientLookup'
import { PatientAccessGrantsPanel } from './PatientAccessGrantsPanel'
import { PatientLookupForm } from './PatientLookupForm'

/**
 * The admin's historia clínica access screen: find a patient by exact document id, then manage
 * which médico/specialist accounts may open their record. The admin never sees clinical data here -
 * only the patient's name (to confirm the match) and who has access - and can't browse patients.
 */
export function PatientAccessPage() {
  const { t } = useTranslation()
  const { patient, isLookingUp, lookupError, lookup, clear } = usePatientLookup()

  return (
    <PageContainer>
      <PageHeader title={t('patientAccess.title')} description={t('patientAccess.subtitle')} />

      <InlineAlert tone="info">{t('patientAccess.privacyNotice')}</InlineAlert>

      <Panel title={t('patientAccess.lookup.title')} description={t('patientAccess.lookup.subtitle')}>
        <PatientLookupForm onLookup={lookup} isLookingUp={isLookingUp} lookupError={lookupError} />
      </Panel>

      {patient && (
        <>
          <section
            aria-label={t('patientAccess.selectedPatient.label')}
            className="flex items-center gap-4 rounded-lg border border-border bg-surface px-4 py-3 sm:px-5"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary">
              <UserRound aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-text-muted">{t('patientAccess.selectedPatient.label')}</p>
              <p className="truncate text-base font-semibold text-text">{patient.fullName}</p>
            </div>
            <Button variant="ghost" size="sm" icon={X} onClick={clear}>
              {t('patientAccess.selectedPatient.clear')}
            </Button>
          </section>
          <PatientAccessGrantsPanel key={patient.patientId} patient={patient} />
        </>
      )}
    </PageContainer>
  )
}
