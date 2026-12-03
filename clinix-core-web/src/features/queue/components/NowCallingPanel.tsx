import { BellRing, Megaphone } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { joinClassNames } from '../../../shared/ui'
import { formatBoardPatientName } from '../boardPatientName'
import type { QueueUpdate } from '../types/queue.types'

interface NowCallingPanelProps {
  /** Most recent first. */
  recentCalls: QueueUpdate[]
  className?: string
}

/**
 * The board's focal point: the latest called patient, their consulting room and médico, on a solid
 * primary fill, pulsing briefly each time a new call arrives (keyed by the call, so the animation
 * restarts); the calls before it listed underneath. Announced politely to assistive tech as well.
 */
export function NowCallingPanel({ recentCalls, className }: NowCallingPanelProps) {
  const { t } = useTranslation()
  const [latestCall, ...previousCalls] = recentCalls

  return (
    <section aria-labelledby="board-now-calling-title" className={joinClassNames('flex flex-col gap-board-gap', className)}>
      <h2 id="board-now-calling-title" className="sr-only">
        {t('queue.board.nowCalling')}
      </h2>
      <div aria-live="polite" aria-atomic="true" className="flex flex-1 flex-col">
        {latestCall && (
          <div
            key={latestCall.appointmentId}
            className="flex flex-1 flex-col justify-center gap-board-gap rounded-board bg-primary p-board-inset text-on-accent motion-safe:animate-board-call"
          >
            <p className="inline-flex items-center gap-3 text-board-body font-bold tracking-wide uppercase">
              <Megaphone aria-hidden="true" className="size-board-icon shrink-0" />
              {t('queue.board.nowCalling')}
            </p>
            <p className="text-board-hero font-extrabold tracking-tight break-words">
              {formatBoardPatientName(latestCall.patientFullName)}
            </p>
            <div className="flex flex-col">
              <span className="text-board-body font-semibold uppercase">{t('queue.board.consultingRoom')}</span>
              <span className="text-board-display font-extrabold tabular-nums">{latestCall.consultingRoomNumber}</span>
            </div>
            <p className="text-board-body font-medium">{t('queue.board.withMedic', { medic: latestCall.medicFullName })}</p>
          </div>
        )}
        {!latestCall && (
          <div className="flex flex-1 flex-col items-center justify-center gap-board-gap rounded-board border border-border bg-surface p-board-inset text-center">
            <BellRing aria-hidden="true" className="size-board-icon text-text-muted" />
            <p className="text-board-heading font-semibold">{t('queue.board.idleTitle')}</p>
            <p className="text-board-body text-text-muted">{t('queue.board.idleDescription')}</p>
          </div>
        )}
      </div>

      {previousCalls.length > 0 && (
        <div className="flex flex-col gap-2 rounded-board border border-border bg-surface p-board-inset">
          <h3 className="text-board-caption font-semibold tracking-wide text-text-muted uppercase">
            {t('queue.board.previousCalls')}
          </h3>
          <ul className="flex flex-col divide-y divide-border">
            {previousCalls.map((call) => (
              <li key={call.appointmentId} className="flex items-baseline justify-between gap-4 py-2 text-board-body">
                <span className="min-w-0 truncate font-semibold">{formatBoardPatientName(call.patientFullName)}</span>
                <span className="shrink-0 text-text-muted tabular-nums">
                  {t('queue.board.roomShort', { room: call.consultingRoomNumber })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
