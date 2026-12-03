import { useTranslation } from 'react-i18next'
import { Field, Select } from '../../../shared/ui'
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

function toRoleFilterValue(selectedValue: string): Role | undefined {
  if (selectedValue === '') {
    return undefined
  }
  return selectedValue as Role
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

  return (
    <div className="grid gap-3 sm:flex sm:flex-wrap sm:items-end sm:gap-4">
      {roleOptions.length > 0 && (
        <Field label={t('users.list.filters.roleLabel')} className="sm:w-56">
          <Select value={roleValue ?? ''} onChange={(event) => onRoleChange(toRoleFilterValue(event.target.value))}>
            <option value="">{t('users.list.filters.allRoles')}</option>
            <RoleSelectOptions roles={roleOptions} />
          </Select>
        </Field>
      )}

      <Field label={t('users.list.filters.statusLabel')} className="sm:w-56">
        <Select
          value={toActiveFilterOption(isActiveValue)}
          onChange={(event) => onIsActiveChange(ACTIVE_FILTER_TO_VALUE[event.target.value as ActiveFilterOption])}
        >
          <option value="all">{t('users.list.filters.allStatuses')}</option>
          <option value="active">{t('users.manage.statusActive')}</option>
          <option value="inactive">{t('users.manage.statusInactive')}</option>
        </Select>
      </Field>
    </div>
  )
}
