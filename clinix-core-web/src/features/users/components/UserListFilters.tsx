import { useTranslation } from 'react-i18next'
import type { Role } from '../../auth/types/auth.types'
import { RoleSelectOptions } from './RoleSelectOptions'

type ActiveFilterOption = 'all' | 'active' | 'inactive'

const ACTIVE_FILTER_TO_VALUE: Record<ActiveFilterOption, boolean | undefined> = {
  all: undefined,
  active: true,
  inactive: false,
}

interface UserListFiltersProps {
  /** Roles the "filter by role" control may offer - empty hides the control entirely, since an
   * empty set means the filter would be meaningless for the signed-in user's role (see
   * `userRoleHierarchy.ts`'s `getListRoleFilterOptions`). */
  roleOptions: readonly Role[]
  roleValue: Role | undefined
  onRoleChange: (role: Role | undefined) => void
  isActiveValue: boolean | undefined
  onIsActiveChange: (isActive: boolean | undefined) => void
}

function toActiveFilterOption(isActiveValue: boolean | undefined): ActiveFilterOption {
  if (isActiveValue === true) {
    return 'active'
  }
  if (isActiveValue === false) {
    return 'inactive'
  }
  return 'all'
}

/** The accounts list's filter bar - role (when meaningful for the signed-in user) and status. */
export function UserListFilters({
  roleOptions,
  roleValue,
  onRoleChange,
  isActiveValue,
  onIsActiveChange,
}: UserListFiltersProps) {
  const { t } = useTranslation()
  const selectClassName =
    'rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary'

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
      {roleOptions.length > 0 && (
        <div className="flex flex-col gap-1">
          <label htmlFor="userListRoleFilter" className="text-sm font-medium text-text">
            {t('users.list.filters.roleLabel')}
          </label>
          <select
            id="userListRoleFilter"
            value={roleValue ?? ''}
            onChange={(event) => onRoleChange(event.target.value === '' ? undefined : (event.target.value as Role))}
            className={selectClassName}
          >
            <option value="">{t('users.list.filters.allRoles')}</option>
            <RoleSelectOptions roles={roleOptions} />
          </select>
        </div>
      )}

      <div className="flex flex-col gap-1">
        <label htmlFor="userListStatusFilter" className="text-sm font-medium text-text">
          {t('users.list.filters.statusLabel')}
        </label>
        <select
          id="userListStatusFilter"
          value={toActiveFilterOption(isActiveValue)}
          onChange={(event) => onIsActiveChange(ACTIVE_FILTER_TO_VALUE[event.target.value as ActiveFilterOption])}
          className={selectClassName}
        >
          <option value="all">{t('users.list.filters.allStatuses')}</option>
          <option value="active">{t('users.manage.statusActive')}</option>
          <option value="inactive">{t('users.manage.statusInactive')}</option>
        </select>
      </div>
    </div>
  )
}
