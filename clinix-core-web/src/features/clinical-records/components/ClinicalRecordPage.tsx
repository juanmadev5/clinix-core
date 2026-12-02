import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ROUTE_PATHS } from '../../../app/routePaths'
import type { Patient } from '../../patients/types/patients.types'
import { isValidPatientId } from '../clinicalRecordValidationRules'
import { AttachmentsSection } from './AttachmentsSection'
import { ConsultationNotesSection } from './ConsultationNotesSection'
import { MedicalBackgroundSection } from './MedicalBackgroundSection'
import { PrescriptionsSection } from './PrescriptionsSection'

type ClinicalRecordTab = 'consultationNotes' | 'prescriptions' | 'medicalBackground' | 'attachments'

const CLINICAL_RECORD_TABS: ClinicalRecordTab[] = ['consultationNotes', 'prescriptions', 'medicalBackground', 'attachments']

interface ClinicalRecordLocationState {
  patient?: Patient
}

const ACTIVE_TAB_CLASS_NAME = 'border-b-2 border-primary px-3 py-2 text-sm font-medium text-primary'
const INACTIVE_TAB_CLASS_NAME =
  'border-b-2 border-transparent px-3 py-2 text-sm font-medium text-text-muted hover:text-text'

/** The patient carried in router state, only when it's the same patient the URL names - router
 * state survives URL edits/history navigation, so a stale one must never put another patient's
 * name above this record. */
function getRoutedPatient(locationState: unknown, patientId: string): Patient | undefined {
  const patient = (locationState as ClinicalRecordLocationState | null)?.patient
  if (patient?.id !== patientId) {
    return undefined
  }
  return patient
}

function getTabClassName(isActive: boolean): string {
  if (isActive) {
    return ACTIVE_TAB_CLASS_NAME
  }
  return INACTIVE_TAB_CLASS_NAME
}

/**
 * The historia clínica screen for one patient: a tablist switching between its four
 * sub-resources (diagnósticos y notas de consulta, recetas, alergias y antecedentes, adjuntos de
 * estudios médicos). Reached only from `PatientListTable`'s per-row link, since
 * `PatientsController` has no `GetById` endpoint yet - the patient's own name/document id travel
 * via router state from that link (`state={{ patient }}`), falling back to showing the raw
 * `patientId` from the URL when that state is missing (e.g. a directly-typed URL) or names a
 * different patient, since there's no endpoint this screen could otherwise call to look the patient back up.
 *
 * The router decodes percent-encoded characters (`%2F`, `%3F`) in `:patientId`, so a crafted URL
 * could otherwise smuggle extra path segments into every request this screen's sections build -
 * a non-UUID `patientId` renders an invalid-link state instead, before any section mounts.
 */
export function ClinicalRecordPage() {
  const { t } = useTranslation()
  const { patientId } = useParams<{ patientId: string }>()
  const location = useLocation()
  const [activeTab, setActiveTab] = useState<ClinicalRecordTab>('consultationNotes')

  if (!isValidPatientId(patientId)) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col gap-3 p-4 sm:p-6">
        <h1 className="text-xl font-semibold text-text">{t('clinicalRecords.title')}</h1>
        <p className="text-sm text-danger" role="alert">
          {t('clinicalRecords.invalidPatientId')}
        </p>
        <Link to={ROUTE_PATHS.patients} className="self-start text-sm font-medium text-primary hover:underline">
          {t('clinicalRecords.backToPatients')}
        </Link>
      </div>
    )
  }

  const patient = getRoutedPatient(location.state, patientId)
  let subtitle = t('clinicalRecords.subtitleFallback', { patientId })
  if (patient) {
    subtitle = t('clinicalRecords.subtitleWithPatient', { fullName: patient.fullName, documentId: patient.documentId })
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 p-4 sm:p-6">
      <div>
        <h1 className="text-xl font-semibold text-text">{t('clinicalRecords.title')}</h1>
        <p className="mt-1 text-sm text-text-muted">{subtitle}</p>
      </div>

      <div role="tablist" aria-label={t('clinicalRecords.title')} className="flex flex-wrap gap-2 border-b border-border">
        {CLINICAL_RECORD_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            id={`clinical-record-tab-${tab}`}
            aria-selected={activeTab === tab}
            aria-controls={`clinical-record-tabpanel-${tab}`}
            onClick={() => setActiveTab(tab)}
            className={getTabClassName(activeTab === tab)}
          >
            {t(`clinicalRecords.tabs.${tab}`)}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`clinical-record-tabpanel-${activeTab}`}
        aria-labelledby={`clinical-record-tab-${activeTab}`}
      >
        {activeTab === 'consultationNotes' && <ConsultationNotesSection patientId={patientId} />}
        {activeTab === 'prescriptions' && <PrescriptionsSection patientId={patientId} />}
        {activeTab === 'medicalBackground' && <MedicalBackgroundSection patientId={patientId} />}
        {activeTab === 'attachments' && <AttachmentsSection patientId={patientId} />}
      </div>
    </div>
  )
}
