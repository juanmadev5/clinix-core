import { useTranslation } from 'react-i18next'
import { StatusDot } from '../../../shared/ui'

interface AccountStatusIndicatorProps {
  isActive: boolean
}

/** An account's active/deactivated status as a `StatusDot` - shared by the accounts table and the
 * account management panel, the two places that render it. */
export function AccountStatusIndicator({ isActive }: AccountStatusIndicatorProps) {
  const { t } = useTranslation()

  if (isActive) {
    return <StatusDot tone="success" label={t('users.manage.statusActive')} />
  }
  return <StatusDot tone="danger" label={t('users.manage.statusInactive')} />
}
