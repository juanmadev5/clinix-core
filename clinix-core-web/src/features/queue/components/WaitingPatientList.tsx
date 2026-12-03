import { Coffee } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '../../../shared/ui'
import { toHourMinute } from '../../../shared/utils/dates'
import type { WaitingPatient } from '../types/queue.types'

interface WaitingPatientListProps {
  waitingPatients: WaitingPatient[]
}

/** The médico's remaining patients for today, in the strict turno order the next call follows. */
export function WaitingPatientList({ waitingPatients }: WaitingPatientListProps) {
  const { t } = useTranslation()

  if (waitingPatients.length === 0) {
    return (
      <EmptyState
        icon={Coffee}
        title={t('queue.medic.noWaitingTitle')}
        description={t('queue.medic.noWaitingDescription')}
      />
    )
  }

  return (
    <ol className="divide-y divide-border">
      {waitingPatients.map((waitingPatient, index) => (
        <li key={waitingPatient.appointmentId} className="flex items-center gap-4 px-4 py-3 sm:px-5">
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-muted text-sm font-semibold text-text-muted tabular-nums"
          >
            {index + 1}
          </span>
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-text">{waitingPatient.patientFullName}</span>
          <time className="shrink-0 text-sm text-text-muted tabular-nums">{toHourMinute(waitingPatient.startTime)}</time>
        </li>
      ))}
    </ol>
  )
}
