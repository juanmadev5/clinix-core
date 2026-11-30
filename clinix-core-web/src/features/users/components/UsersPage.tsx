import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/hooks/useAuth'
import { PaginationControls } from '../../../shared/components/PaginationControls'
import { useUserList } from '../hooks/useUserList'
import { getListRoleFilterOptions } from '../userRoleHierarchy'
import type { PasswordResetResult, UserAccount, UserAccountStatus } from '../types/users.types'
import { CreateUserForm } from './CreateUserForm'
import { UserAccountActionsPanel } from './UserAccountActionsPanel'
import { UserAccountsTable } from './UserAccountsTable'
import { UserListFilters } from './UserListFilters'

/**
 * The users-management screen: creating a new account, browsing the paginated list of accounts
 * the signed-in role is allowed to see, and managing whichever account the acting user selects
 * from that list (deactivate/reactivate, reset its password) - not just the one just created.
 */
export function UsersPage() {
  const { t } = useTranslation()
  const { user: actingUser } = useAuth()
  const {
    accounts,
    page,
    totalPages,
    isLoading,
    listError,
    roleFilter,
    isActiveFilter,
    setRoleFilter,
    setIsActiveFilter,
    setPage,
    refetch,
  } = useUserList()
  const [selectedAccount, setSelectedAccount] = useState<UserAccountStatus | null>(null)
  const [lastPasswordReset, setLastPasswordReset] = useState<PasswordResetResult | null>(null)

  const roleFilterOptions = actingUser ? getListRoleFilterOptions(actingUser.role) : []

  const handleCreated = (account: UserAccount) => {
    setSelectedAccount({ ...account, isActive: true })
    setLastPasswordReset(null)
    refetch()
  }

  const handleStatusChanged = (status: UserAccountStatus) => {
    setSelectedAccount(status)
    refetch()
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 p-4 sm:p-6">
      <section className="flex flex-col gap-4">
        <div>
          <h1 className="text-xl font-semibold text-text">{t('users.create.title')}</h1>
          <p className="mt-1 text-sm text-text-muted">{t('users.create.subtitle')}</p>
        </div>
        <CreateUserForm onCreated={handleCreated} />
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-semibold text-text">{t('users.list.title')}</h2>
          <p className="mt-1 text-sm text-text-muted">{t('users.list.subtitle')}</p>
        </div>

        <UserListFilters
          roleOptions={roleFilterOptions}
          roleValue={roleFilter}
          onRoleChange={setRoleFilter}
          isActiveValue={isActiveFilter}
          onIsActiveChange={setIsActiveFilter}
        />

        {listError ? (
          <p className="text-sm text-danger" role="alert">
            {t('users.list.errors.generic')}
          </p>
        ) : (
          <>
            <UserAccountsTable
              accounts={accounts}
              isLoading={isLoading}
              selectedAccountId={selectedAccount?.id ?? null}
              onSelectAccount={setSelectedAccount}
            />
            <PaginationControls page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </section>

      {selectedAccount && (
        <section className="flex flex-col gap-4">
          <div>
            <h2 className="text-lg font-semibold text-text">{t('users.manage.title')}</h2>
            <p className="mt-1 text-sm text-text-muted">{t('users.manage.subtitle')}</p>
          </div>
          <UserAccountActionsPanel
            account={selectedAccount}
            lastPasswordReset={lastPasswordReset}
            onStatusChanged={handleStatusChanged}
            onPasswordReset={setLastPasswordReset}
          />
        </section>
      )}
    </div>
  )
}
