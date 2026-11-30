import type { useTranslation } from 'react-i18next'
import type { Role } from '../auth/types/auth.types'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

const ROLE_LABEL_KEYS: Record<Role, string> = {
  SysAdmin: 'users.roles.sysAdmin',
  Admin: 'users.roles.admin',
  Medic: 'users.roles.medic',
  Special: 'users.roles.special',
  Reception: 'users.roles.reception',
  Display: 'users.roles.display',
}

/** The localized display label for a role - used anywhere this feature shows a role to the
 * user (the create-account role picker, an account's details). */
export function getRoleLabel(t: TranslateFunction, role: Role): string {
  return t(ROLE_LABEL_KEYS[role])
}
