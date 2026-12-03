import { ArrowLeft, Maximize, Minimize } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { getButtonClassName, IconButton, joinClassNames } from '../../../shared/ui'
import { useFullscreen } from '../hooks/useFullscreen'

interface BoardControlsProps {
  backPath: string
  backState?: unknown
  className?: string
}

/**
 * The operator's controls on the board - a way back into the app and a fullscreen toggle. Kept out
 * of sight for the waiting room: invisible until the header is hovered or one of them gets
 * keyboard focus (and unclickable while hidden), and always visible on touch screens, where
 * there's no hover to reveal them. Positioned by the caller so they never take layout space.
 */
export function BoardControls({ backPath, backState, className }: BoardControlsProps) {
  const { t } = useTranslation()
  const { isSupported, isFullscreen, toggleFullscreen } = useFullscreen()

  return (
    <div
      className={joinClassNames(
        'pointer-events-none flex items-center gap-2 opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 focus-within:pointer-events-auto focus-within:opacity-100 pointer-coarse:pointer-events-auto pointer-coarse:opacity-100',
        className,
      )}
    >
      <Link to={backPath} state={backState} className={getButtonClassName({ variant: 'secondary', size: 'sm' })}>
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t('queue.board.back')}
      </Link>
      {isSupported && (
        <IconButton
          variant="secondary"
          size="sm"
          icon={isFullscreen ? Minimize : Maximize}
          label={isFullscreen ? t('queue.board.exitFullscreen') : t('queue.board.enterFullscreen')}
          onClick={toggleFullscreen}
        />
      )}
    </div>
  )
}
