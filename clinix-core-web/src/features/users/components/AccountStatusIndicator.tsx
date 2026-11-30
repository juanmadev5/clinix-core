import { useTranslation } from 'react-i18next'

interface AccountStatusIndicatorProps {
  isActive: boolean
}

/** A color dot plus its text label - deliberately not a pill/badge, per this screen's "status is
 * a dot and text, not a generic badge" convention. Shared by the accounts table and the account
 * management panel, the two places that render an account's active/deactivated status. */
export function AccountStatusIndicator({ isActive }: AccountStatusIndicatorProps) {
  const { t } = useTranslation()

  let dotColorClassName = 'bg-danger'
  let textColorClassName = 'text-danger'
  let statusLabel = t('users.manage.statusInactive')
  if (isActive) {
    dotColorClassName = 'bg-success'
    textColorClassName = 'text-success'
    statusLabel = t('users.manage.statusActive')
  }

  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${dotColorClassName}`} />
      <span className={textColorClassName}>{statusLabel}</span>
    </span>
  )
}
