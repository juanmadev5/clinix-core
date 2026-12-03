import { CircleCheck, FileText } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { buildPatientClinicalRecordPath } from '../../../app/routePaths'
import { Button, getButtonClassName } from '../../../shared/ui'
import { formatDate } from '../../../shared/utils/dates'
import { usePatient } from '../../patients/hooks/usePatient'
import type { CurrentPatient } from '../types/queue.types'

interface CurrentPatientCardProps {
  currentPatient: CurrentPatient
  onComplete: () => void
  isCompleting: boolean
}

/**
 * The patient the médico is attending right now, with the two things they'll do next: open the
 * historia clínica, and finish the consultation. The queue only carries the patient's id and name,
 * so the rest of their identification (document, date of birth - to confirm it's the right person)
 * is loaded by id, and handed to the clinical record screen in router state the same way the
 * patient list does, so it doesn't have to load it again.
 */
export function CurrentPatientCard({ currentPatient, onComplete, isCompleting }: CurrentPatientCardProps) {
  const { t, i18n } = useTranslation()
  const { patient } = usePatient(currentPatient.patientId, undefined)

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-xs font-semibold tracking-wide text-primary uppercase">{t('queue.medic.inConsultation')}</p>
        <p className="text-2xl font-semibold tracking-tight break-words text-text">{currentPatient.patientFullName}</p>
        {patient && (
          <p className="text-sm text-text-muted">
            {t('queue.medic.patientIdentification', {
              documentId: patient.documentId,
              dateOfBirth: formatDate(patient.dateOfBirth, i18n.language),
            })}
          </p>
        )}
      </div>
      <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
        <Link
          to={buildPatientClinicalRecordPath(currentPatient.patientId)}
          state={patient ? { patient } : undefined}
          className={getButtonClassName({ variant: 'secondary', size: 'md' })}
        >
          <FileText aria-hidden="true" className="size-4" />
          {t('clinicalRecords.viewLink')}
        </Link>
        <Button
          variant="primary"
          icon={CircleCheck}
          onClick={onComplete}
          isLoading={isCompleting}
          loadingLabel={t('queue.medic.completing')}
        >
          {t('queue.medic.complete')}
        </Button>
      </div>
    </div>
  )
}
