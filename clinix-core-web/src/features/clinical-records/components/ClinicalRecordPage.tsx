import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ROUTE_PATHS } from '../../../app/routePaths'
import { getButtonClassName, InlineAlert, PageContainer, PageHeader, Tabs } from '../../../shared/ui'
import type { Patient } from '../../patients/types/patients.types'
import { isValidPatientId } from '../clinicalRecordValidationRules'
import { AttachmentsSection } from './AttachmentsSection'
import { ClinicalRecordPatientHeader } from './ClinicalRecordPatientHeader'
import { ConsultationNotesSection } from './ConsultationNotesSection'
import { MedicalBackgroundSection } from './MedicalBackgroundSection'
import { PrescriptionsSection } from './PrescriptionsSection'

type ClinicalRecordTab = 'consultationNotes' | 'prescriptions' | 'medicalBackground' | 'attachments'

const CLINICAL_RECORD_TABS: readonly ClinicalRecordTab[] = [
  'consultationNotes',
  'prescriptions',
  'medicalBackground',
  'attachments',
]

interface ClinicalRecordLocationState {
  patient?: Patient
}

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

/**
 * The historia clínica screen for one patient: a patient header above accessible tabs switching
 * between its four sub-resources (diagnósticos y notas de consulta, recetas, alergias y
 * antecedentes, adjuntos de estudios médicos). The active panel is keyed by `patientId`, so moving
 * to another patient's record never reuses a section's state from the previous one. The patient
 * list's per-row link carries the patient in router state (`state={{ patient }}`), so the header
 * renders without a round trip; when that state is missing (a reload, a typed or shared URL) or
 * names a different patient, the header loads the patient by id instead.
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

  const backToPatientsLink = (
    <Link to={ROUTE_PATHS.patients} className={getButtonClassName({ variant: 'ghost', size: 'sm' })}>
      <ArrowLeft aria-hidden="true" className="size-4" />
      {t('clinicalRecords.backToPatients')}
    </Link>
  )

  if (!isValidPatientId(patientId)) {
    return (
      <PageContainer>
        <PageHeader title={t('clinicalRecords.title')} actions={backToPatientsLink} />
        <InlineAlert>{t('clinicalRecords.invalidPatientId')}</InlineAlert>
      </PageContainer>
    )
  }

  const routedPatient = getRoutedPatient(location.state, patientId)
  const tabItems = CLINICAL_RECORD_TABS.map((tab) => ({ value: tab, label: t(`clinicalRecords.tabs.${tab}`) }))

  return (
    <PageContainer>
      <ClinicalRecordPatientHeader patientId={patientId} routedPatient={routedPatient} actions={backToPatientsLink} />

      <Tabs
        label={t('clinicalRecords.title')}
        idPrefix="clinical-record"
        items={tabItems}
        activeValue={activeTab}
        onActiveValueChange={setActiveTab}
      >
        <div key={patientId}>
          {activeTab === 'consultationNotes' && <ConsultationNotesSection patientId={patientId} />}
          {activeTab === 'prescriptions' && <PrescriptionsSection patientId={patientId} />}
          {activeTab === 'medicalBackground' && <MedicalBackgroundSection patientId={patientId} />}
          {activeTab === 'attachments' && <AttachmentsSection patientId={patientId} />}
        </div>
      </Tabs>
    </PageContainer>
  )
}
