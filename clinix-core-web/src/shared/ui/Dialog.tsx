import { useId } from 'react'
import type { AriaRole, ReactNode } from 'react'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { joinClassNames } from './classNames'
import { IconButton } from './IconButton'
import { useModalDialog } from './useModalDialog'

export type DialogSize = 'sm' | 'md' | 'lg'

const SIZE_CLASS_NAMES: Record<DialogSize, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
}

interface DialogProps {
  isOpen: boolean
  onClose: () => void
  title: string
  description?: string
  size?: DialogSize
  /** Pinned below the scrolling body - typically the dialog's buttons. */
  footer?: ReactNode
  /** `alertdialog` for a confirmation that interrupts the user's flow. */
  role?: Extract<AriaRole, 'dialog' | 'alertdialog'>
  children: ReactNode
}

/**
 * A centered modal on a native `<dialog>`. Its content only mounts while open, so a form inside
 * always starts fresh. The `<dialog>` itself is a transparent full-viewport layer (the dimmed
 * `::backdrop` shows through it) that centers the visible panel; the close button comes last in
 * the DOM so the browser's initial focus lands on the first field, not on "close".
 */
export function Dialog({
  isOpen,
  onClose,
  title,
  description,
  size = 'md',
  footer,
  role,
  children,
}: DialogProps) {
  const { t } = useTranslation()
  const { dialogRef, handleNativeClose } = useModalDialog(isOpen, onClose)
  const titleId = useId()
  const descriptionId = useId()

  return (
    <dialog
      ref={dialogRef}
      role={role}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={handleNativeClose}
      className="m-0 h-full max-h-none w-full max-w-none bg-transparent p-4 backdrop:bg-overlay open:flex open:items-center open:justify-center sm:p-6"
    >
      {isOpen && (
        <div
          className={joinClassNames(
            'relative flex max-h-full w-full flex-col overflow-hidden rounded-xl border border-border bg-surface text-text shadow-floating',
            SIZE_CLASS_NAMES[size],
          )}
        >
          <div className="flex flex-col gap-1 border-b border-border py-4 pr-14 pl-5 sm:pl-6">
            <h2 id={titleId} className="text-lg font-semibold text-text">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="text-sm text-text-muted">
                {description}
              </p>
            )}
          </div>
          <div className="overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
          {footer && (
            <div className="flex flex-col-reverse gap-2 border-t border-border bg-surface-muted px-5 py-4 *:w-full sm:flex-row sm:justify-end sm:px-6 sm:*:w-auto">
              {footer}
            </div>
          )}
          <IconButton icon={X} label={t('common.close')} onClick={onClose} className="absolute top-3 right-3" />
        </div>
      )}
    </dialog>
  )
}
