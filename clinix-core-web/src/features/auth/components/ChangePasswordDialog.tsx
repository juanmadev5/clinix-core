import { useTranslation } from 'react-i18next'
import { Dialog, useShowToast } from '../../../shared/ui'
import { ChangePasswordForm } from './ChangePasswordForm'

interface ChangePasswordDialogProps {
  isOpen: boolean
  onClose: () => void
}

/** The voluntary "change my password" flow, opened from the user menu - the same form the forced
 * change-password screen uses, inside a dialog. */
export function ChangePasswordDialog({ isOpen, onClose }: ChangePasswordDialogProps) {
  const { t } = useTranslation()
  const showToast = useShowToast()

  const handleChanged = () => {
    onClose()
    showToast(t('auth.changePassword.success'))
  }

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={t('auth.changePassword.voluntary.title')}
      description={t('auth.changePassword.voluntary.subtitle')}
      size="sm"
    >
      <ChangePasswordForm onChanged={handleChanged} onCancel={onClose} />
    </Dialog>
  )
}
