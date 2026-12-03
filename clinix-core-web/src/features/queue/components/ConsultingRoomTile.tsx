import { useTranslation } from 'react-i18next'
import { toHourMinute } from '../../../shared/utils/dates'
import { formatBoardPatientName } from '../boardPatientName'
import type { MedicQueue } from '../types/queue.types'

/** How many waiting patients a tile lists - enough to let people see they're coming up, few enough
 * to keep every tile the same, readable height. */
const VISIBLE_WAITING_PATIENT_COUNT = 3

interface ConsultingRoomTileProps {
  medicQueue: MedicQueue
}

/** One médico's consulting room on the board: the room number, very large, the médico, who's being
 * attended now and the next few waiting, in turno order. */
export function ConsultingRoomTile({ medicQueue }: ConsultingRoomTileProps) {
  const { t } = useTranslation()
  const { consultingRoomNumber, currentPatient, waitingQueue } = medicQueue
  const visibleWaitingPatients = waitingQueue.slice(0, VISIBLE_WAITING_PATIENT_COUNT)
  const hiddenWaitingCount = waitingQueue.length - visibleWaitingPatients.length

  return (
    <article className="flex flex-col gap-board-gap rounded-board border border-border bg-surface p-board-inset">
      <header className="flex items-end justify-between gap-board-gap">
        <div className="flex min-w-0 flex-col">
          <span className="text-board-caption font-semibold tracking-wide text-text-muted uppercase">
            {t('queue.board.consultingRoom')}
          </span>
          <span className="text-board-display font-extrabold text-primary tabular-nums">
            {consultingRoomNumber ?? t('queue.board.noRoomNumber')}
          </span>
        </div>
        <p className="min-w-0 text-right text-board-body font-semibold break-words">
          {medicQueue.medicFirstName} {medicQueue.medicLastName}
        </p>
      </header>

      <div className="flex flex-col gap-1 border-t border-border pt-board-gap">
        <span className="text-board-caption font-semibold tracking-wide text-text-muted uppercase">
          {t('queue.board.inConsultation')}
        </span>
        {currentPatient && (
          <span className="text-board-heading font-bold">{formatBoardPatientName(currentPatient.patientFullName)}</span>
        )}
        {!currentPatient && <span className="text-board-body text-text-muted">{t('queue.board.noCurrentPatient')}</span>}
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-board-caption font-semibold tracking-wide text-text-muted uppercase">
          {t('queue.board.upNext')}
        </span>
        {visibleWaitingPatients.length === 0 && (
          <span className="text-board-body text-text-muted">{t('queue.board.noWaitingPatients')}</span>
        )}
        {visibleWaitingPatients.length > 0 && (
          <ol className="flex flex-col gap-1">
            {visibleWaitingPatients.map((waitingPatient) => (
              <li key={waitingPatient.appointmentId} className="flex items-baseline gap-3 text-board-body">
                <span className="shrink-0 text-text-muted tabular-nums">{toHourMinute(waitingPatient.startTime)}</span>
                <span className="min-w-0 truncate font-medium">{formatBoardPatientName(waitingPatient.patientFullName)}</span>
              </li>
            ))}
          </ol>
        )}
        {hiddenWaitingCount > 0 && (
          <span className="text-board-caption text-text-muted">
            {t('queue.board.moreWaiting', { count: hiddenWaitingCount })}
          </span>
        )}
      </div>
    </article>
  )
}
