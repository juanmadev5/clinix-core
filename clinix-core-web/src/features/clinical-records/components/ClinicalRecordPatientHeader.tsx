import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '../../../shared/ui'
import { calculateAgeInYears } from '../../../shared/utils/dates'
import { usePatient } from '../../patients/hooks/usePatient'
import { PATIENT_NOT_FOUND_CODE } from '../../patients/services/patientErrorCodes'
import type { Patient } from '../../patients/types/patients.types'

interface ClinicalRecordPatientHeaderProps {
  patientId: string
  /** The patient carried in router state from the patient list, when it names this same patient -
   * spares the by-id request. */
  routedPatient: Patient | undefined
  actions: ReactNode
}

/** The historia clínica's page header: who the record belongs to (name, document id, age), loaded
 * by id whenever it didn't arrive with the navigation (a reload, a typed or shared URL). */
export function ClinicalRecordPatientHeader({ patientId, routedPatient, actions }: ClinicalRecordPatientHeaderProps) {
  const { t } = useTranslation()
  const { patient, isLoading, loadError } = usePatient(patientId, routedPatient)
  const eyebrow = t('clinicalRecords.title')

  if (patient) {
    const age = t('clinicalRecords.ageYears', { count: calculateAgeInYears(patient.dateOfBirth) })
    return (
      <PageHeader
        eyebrow={eyebrow}
        title={patient.fullName}
        description={t('clinicalRecords.patientSummary', { documentId: patient.documentId, age })}
        actions={actions}
      />
    )
  }

  if (isLoading) {
    return (
      <PageHeader
        eyebrow={eyebrow}
        title={<span className="text-text-muted">{t('clinicalRecords.loadingPatient')}</span>}
        actions={actions}
      />
    )
  }

  let description = t('clinicalRecords.subtitleFallback', { patientId })
  if (loadError?.code === PATIENT_NOT_FOUND_CODE) {
    description = t('clinicalRecords.errors.patientNotFound')
  }
  return (
    <PageHeader eyebrow={eyebrow} title={t('clinicalRecords.unknownPatientTitle')} description={description} actions={actions} />
  )
}
