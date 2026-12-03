import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from './Button'
import { Dialog } from './Dialog'

interface ConfirmDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  description: string
  confirmLabel: string
  /** Defaults to the generic "Cancel" - override when that word would be ambiguous (e.g. when the
   * action being confirmed is itself a cancellation). */
  dismissLabel?: string
  isConfirming?: boolean
  confirmingLabel?: string
  tone?: 'danger' | 'primary'
  /** Extra content between the description and the buttons (e.g. which record is affected). */
  children?: ReactNode
}

/** A required second step before an irreversible or destructive action - an `alertdialog`, so
 * assistive tech announces it as an interruption that needs an answer. */
export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  dismissLabel,
  isConfirming = false,
  confirmingLabel,
  tone = 'danger',
  children,
}: ConfirmDialogProps) {
  const { t } = useTranslation()

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      role="alertdialog"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isConfirming}>
            {dismissLabel ?? t('common.cancel')}
          </Button>
          <Button variant={tone} onClick={onConfirm} isLoading={isConfirming} loadingLabel={confirmingLabel}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Dialog>
  )
}
