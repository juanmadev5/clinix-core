import { Settings2, UsersRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, EmptyState, Table, TableSkeleton, TBody, TD, TH, THead, TR } from '../../../shared/ui'
import { getRoleLabel } from '../roleLabels'
import type { UserAccountStatus } from '../types/users.types'
import { AccountStatusIndicator } from './AccountStatusIndicator'

interface UserAccountsTableProps {
  accounts: UserAccountStatus[]
  isLoading: boolean
  selectedAccountId: string | null
  onSelectAccount: (account: UserAccountStatus) => void
}

const ACCOUNT_COLUMN_COUNT = 5

/**
 * The accounts list - each row's "Manage" button opens the management panel for that account. The
 * whole row is also clickable as a larger pointer target; the button is what keyboard and
 * screen-reader users reach, so the row itself isn't a second tab stop.
 */
export function UserAccountsTable({ accounts, isLoading, selectedAccountId, onSelectAccount }: UserAccountsTableProps) {
  const { t } = useTranslation()

  if (isLoading) {
    return <TableSkeleton label={t('users.list.loading')} columnCount={ACCOUNT_COLUMN_COUNT} />
  }

  if (accounts.length === 0) {
    return <EmptyState icon={UsersRound} title={t('users.list.empty')} />
  }

  return (
    <Table isStackedOnMobile>
      <THead>
        <tr>
          <TH>{t('users.list.columns.name')}</TH>
          <TH>{t('users.list.columns.email')}</TH>
          <TH>{t('users.list.columns.role')}</TH>
          <TH>{t('users.list.columns.status')}</TH>
          <TH isLabelHidden align="end">
            {t('users.list.columns.actions')}
          </TH>
        </tr>
      </THead>
      <TBody>
        {accounts.map((account) => {
          const fullName = `${account.firstName} ${account.lastName}`
          return (
            <TR key={account.id} isSelected={account.id === selectedAccountId} onClick={() => onSelectAccount(account)}>
              <TD label={t('users.list.columns.name')} isFullWidthOnMobile>
                <span className="font-medium">{fullName}</span>
              </TD>
              <TD label={t('users.list.columns.email')} isFullWidthOnMobile>
                <span className="text-text-muted">{account.email}</span>
              </TD>
              <TD label={t('users.list.columns.role')}>{getRoleLabel(t, account.role)}</TD>
              <TD label={t('users.list.columns.status')}>
                <AccountStatusIndicator isActive={account.isActive} />
              </TD>
              <TD isFullWidthOnMobile align="end">
                <Button
                  size="sm"
                  icon={Settings2}
                  aria-label={t('users.list.manageAccountFor', { name: fullName })}
                  onClick={(event) => {
                    event.stopPropagation()
                    onSelectAccount(account)
                  }}
                >
                  {t('users.list.manageAccount')}
                </Button>
              </TD>
            </TR>
          )
        })}
      </TBody>
    </Table>
  )
}
