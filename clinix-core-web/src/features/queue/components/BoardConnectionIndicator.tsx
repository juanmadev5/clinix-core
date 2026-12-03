import { useTranslation } from 'react-i18next'
import { joinClassNames } from '../../../shared/ui'
import type { QueueConnectionStatus } from '../hooks/useCorridorQueueConnection'

const DOT_CLASS_NAMES: Record<QueueConnectionStatus, string> = {
  live: 'bg-success',
  connecting: 'bg-warning',
  reconnecting: 'bg-warning motion-safe:animate-pulse',
  offline: 'bg-danger',
}

interface BoardConnectionIndicatorProps {
  status: QueueConnectionStatus
}

/** The board's real-time link state as a dot plus its label - the label always carries the meaning,
 * the color only reinforces it. Sized with the board's fluid tokens. */
export function BoardConnectionIndicator({ status }: BoardConnectionIndicatorProps) {
  const { t } = useTranslation()

  return (
    <span role="status" className="inline-flex items-center gap-2 text-board-caption text-text-muted">
      <span aria-hidden="true" className={joinClassNames('size-board-dot shrink-0 rounded-full', DOT_CLASS_NAMES[status])} />
      {t(`queue.board.connection.${status}`)}
    </span>
  )
}
