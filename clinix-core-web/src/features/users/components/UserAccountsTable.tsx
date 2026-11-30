import type { KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { getRoleLabel } from '../roleLabels'
import type { UserAccountStatus } from '../types/users.types'

interface UserAccountsTableProps {
  accounts: UserAccountStatus[]
  isLoading: boolean
  selectedAccountId: string | null
  onSelectAccount: (account: UserAccountStatus) => void
}

const SELECTABLE_ROW_KEYS = ['Enter', ' ']

function handleRowKeyDown(event: KeyboardEvent<HTMLTableRowElement>, onSelect: () => void) {
  if (!SELECTABLE_ROW_KEYS.includes(event.key)) {
    return
  }
  event.preventDefault()
  onSelect()
}

/**
 * The accounts list - every row is clickable (and keyboard-selectable) to open the management
 * panel for that account, per this screen's "click a row to manage it" flow. Wrapped in
 * `overflow-x-auto` so the table stays usable at narrow viewports without a separate mobile
 * layout, per the responsive-design convention's minimum verification set.
 */
export function UserAccountsTable({ accounts, isLoading, selectedAccountId, onSelectAccount }: UserAccountsTableProps) {
  const { t } = useTranslation()

  if (isLoading) {
    return <p className="text-sm text-text-muted">{t('users.list.loading')}</p>
  }

  if (accounts.length === 0) {
    return <p className="text-sm text-text-muted">{t('users.list.empty')}</p>
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-left text-sm">
        <thead className="bg-background text-text-muted">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">
              {t('users.list.columns.name')}
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              {t('users.list.columns.email')}
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              {t('users.list.columns.role')}
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              {t('users.list.columns.status')}
            </th>
          </tr>
        </thead>
        <tbody>
          {accounts.map((account) => {
            const isSelected = account.id === selectedAccountId
            return (
              <tr
                key={account.id}
                tabIndex={0}
                aria-selected={isSelected}
                onClick={() => onSelectAccount(account)}
                onKeyDown={(event) => handleRowKeyDown(event, () => onSelectAccount(account))}
                className={`cursor-pointer border-t border-border transition-colors hover:bg-background focus:outline-2 focus:outline-primary ${
                  isSelected ? 'bg-background' : ''
                }`}
              >
                <td className="whitespace-nowrap px-3 py-2 text-text">
                  {account.firstName} {account.lastName}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-text">{account.email}</td>
                <td className="whitespace-nowrap px-3 py-2 text-text">{getRoleLabel(t, account.role)}</td>
                <td className={`whitespace-nowrap px-3 py-2 ${account.isActive ? 'text-success' : 'text-danger'}`}>
                  {account.isActive ? t('users.manage.statusActive') : t('users.manage.statusInactive')}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
