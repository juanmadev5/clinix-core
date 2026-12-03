import { Volume2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../shared/ui'

interface VoiceAnnouncementPromptProps {
  onEnable: () => void
  onDismiss: () => void
}

/** Floats over the bottom of the board until answered - browsers only let a page speak after a
 * user gesture, so someone has to click once per tab to turn announcements on. */
export function VoiceAnnouncementPrompt({ onEnable, onDismiss }: VoiceAnnouncementPromptProps) {
  const { t } = useTranslation()

  return (
    <div
      role="region"
      aria-label={t('queue.board.voice.title')}
      className="fixed inset-x-0 bottom-0 z-40 flex justify-center p-board-inset"
    >
      <div className="flex w-full max-w-3xl flex-col gap-4 rounded-board border border-border bg-surface p-board-inset shadow-floating sm:flex-row sm:items-center">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary">
          <Volume2 aria-hidden="true" className="size-6" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-board-body font-semibold">{t('queue.board.voice.title')}</p>
          <p className="text-board-caption text-text-muted">{t('queue.board.voice.description')}</p>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <Button variant="ghost" onClick={onDismiss}>
            {t('queue.board.voice.dismiss')}
          </Button>
          <Button variant="primary" icon={Volume2} onClick={onEnable}>
            {t('queue.board.voice.enable')}
          </Button>
        </div>
      </div>
    </div>
  )
}
