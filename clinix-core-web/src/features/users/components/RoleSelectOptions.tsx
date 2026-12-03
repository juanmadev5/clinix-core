import { useTranslation } from 'react-i18next'
import type { Role } from '../../auth/types/auth.types'
import { getRoleLabel } from '../roleLabels'

interface RoleSelectOptionsProps {
  roles: readonly Role[]
}

/** Renders one `<option>` per role, localized - shared by any `<select>` this feature offers a
 * role through. */
export function RoleSelectOptions({ roles }: RoleSelectOptionsProps) {
  const { t } = useTranslation()

  return (
    <>
      {roles.map((role) => (
        <option key={role} value={role}>
          {getRoleLabel(t, role)}
        </option>
      ))}
    </>
  )
}
