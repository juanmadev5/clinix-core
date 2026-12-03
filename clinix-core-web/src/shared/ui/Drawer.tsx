import { useId } from 'react'
import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { joinClassNames } from './classNames'
import { IconButton } from './IconButton'
import { useModalDialog } from './useModalDialog'

export type DrawerSide = 'left' | 'right'
export type DrawerSize = 'sm' | 'md'

const SIZE_CLASS_NAMES: Record<DrawerSize, string> = {
  sm: 'max-w-xs',
  md: 'max-w-md',
}

const SIDE_CLASS_NAMES: Record<DrawerSide, { layer: string; panel: string }> = {
  left: { layer: 'open:justify-start', panel: 'border-r' },
  right: { layer: 'open:justify-end', panel: 'border-l' },
}

interface DrawerProps {
  isOpen: boolean
  onClose: () => void
  title: string
  description?: string
  side?: DrawerSide
  size?: DrawerSize
  children: ReactNode
}

/** A full-height side sheet on the same native-`<dialog>` mechanics as `Dialog` (focus trap, Esc,
 * inert background, focus returned on close) - for navigation on small screens and for detail
 * panels that shouldn't cover the list they were opened from. */
export function Drawer({ isOpen, onClose, title, description, side = 'right', size = 'md', children }: DrawerProps) {
  const { t } = useTranslation()
  const { dialogRef, handleNativeClose } = useModalDialog(isOpen, onClose)
  const titleId = useId()
  const descriptionId = useId()
  const sideClassNames = SIDE_CLASS_NAMES[side]

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={handleNativeClose}
      className={joinClassNames(
        'm-0 h-full max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-overlay open:flex',
        sideClassNames.layer,
      )}
    >
      {isOpen && (
        <div
          className={joinClassNames(
            'relative flex h-full w-full flex-col border-border bg-surface text-text shadow-floating',
            SIZE_CLASS_NAMES[size],
            sideClassNames.panel,
          )}
        >
          <div className="flex flex-col gap-1 border-b border-border py-4 pr-14 pl-5">
            <h2 id={titleId} className="text-lg font-semibold text-text">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="text-sm text-text-muted">
                {description}
              </p>
            )}
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
          <IconButton icon={X} label={t('common.close')} onClick={onClose} className="absolute top-3 right-3" />
        </div>
      )}
    </dialog>
  )
}
