import { useState } from 'react'
import { UserPlus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PaginationControls } from '../../../shared/components/PaginationControls'
import { Button, Dialog, Drawer, InlineAlert, PageContainer, PageHeader, Panel, PanelBody, useShowToast } from '../../../shared/ui'
import { useAuth } from '../../auth/hooks/useAuth'
import { useUserList } from '../hooks/useUserList'
import { getCreatableRoles, getListRoleFilterOptions } from '../userRoleHierarchy'
import type { PasswordResetResult, UserAccount, UserAccountStatus } from '../types/users.types'
import { CreateUserForm } from './CreateUserForm'
import { UserAccountActionsPanel } from './UserAccountActionsPanel'
import { UserAccountsTable } from './UserAccountsTable'
import { UserListFilters } from './UserListFilters'

/**
 * The users-management screen: the paginated list of accounts the signed-in role is allowed to
 * see, a "new account" dialog, and a side panel for managing whichever account the acting user
 * selects from that list (deactivate/reactivate, reset its password).
 */
export function UsersPage() {
  const { t } = useTranslation()
  const showToast = useShowToast()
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
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [selectedAccount, setSelectedAccount] = useState<UserAccountStatus | null>(null)
  const [lastPasswordReset, setLastPasswordReset] = useState<PasswordResetResult | null>(null)

  const roleFilterOptions = actingUser ? getListRoleFilterOptions(actingUser.role) : []
  const canCreateAccounts = actingUser !== null && getCreatableRoles(actingUser.role).length > 0

  const handleCreated = (account: UserAccount) => {
    setIsCreateDialogOpen(false)
    showToast(t('users.create.success', { email: account.email }))
    refetch()
  }

  const handleStatusChanged = (status: UserAccountStatus) => {
    setSelectedAccount(status)
    refetch()
  }

  const handleSelectAccount = (account: UserAccountStatus) => {
    setSelectedAccount(account)
    setLastPasswordReset(null)
  }

  return (
    <PageContainer>
      <PageHeader
        title={t('users.navLabel')}
        description={t('users.list.subtitle')}
        actions={
          canCreateAccounts && (
            <Button variant="primary" icon={UserPlus} onClick={() => setIsCreateDialogOpen(true)}>
              {t('users.list.newAccount')}
            </Button>
          )
        }
      />

      <Panel
        isFlush
        toolbar={
          <UserListFilters
            roleOptions={roleFilterOptions}
            roleValue={roleFilter}
            onRoleChange={setRoleFilter}
            isActiveValue={isActiveFilter}
            onIsActiveChange={setIsActiveFilter}
          />
        }
      >
        {listError && (
          <PanelBody>
            <InlineAlert>{t('users.list.errors.generic')}</InlineAlert>
          </PanelBody>
        )}
        {!listError && (
          <>
            <UserAccountsTable
              accounts={accounts}
              isLoading={isLoading}
              selectedAccountId={selectedAccount?.id ?? null}
              onSelectAccount={handleSelectAccount}
            />
            <PaginationControls page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </Panel>

      <Dialog
        isOpen={isCreateDialogOpen}
        onClose={() => setIsCreateDialogOpen(false)}
        title={t('users.create.title')}
        description={t('users.create.subtitle')}
      >
        <CreateUserForm onCreated={handleCreated} onCancel={() => setIsCreateDialogOpen(false)} />
      </Dialog>

      <Drawer
        isOpen={selectedAccount !== null}
        onClose={() => setSelectedAccount(null)}
        title={t('users.manage.title')}
        description={t('users.manage.subtitle')}
      >
        {selectedAccount && (
          <UserAccountActionsPanel
            key={selectedAccount.id}
            account={selectedAccount}
            lastPasswordReset={lastPasswordReset}
            onStatusChanged={handleStatusChanged}
            onPasswordReset={setLastPasswordReset}
          />
        )}
      </Drawer>
    </PageContainer>
  )
}
