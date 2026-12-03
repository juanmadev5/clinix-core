import {
  CalendarDays,
  ClipboardList,
  DoorOpen,
  ScrollText,
  ShieldCheck,
  Signpost,
  Stethoscope,
  UserCog,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { APPOINTMENT_ACCESS_ROLES } from '../features/appointments/appointmentAccessRules'
import { AUDIT_EVENT_VIEW_ROLES } from '../features/audit-events/auditEventAccessRules'
import type { Role } from '../features/auth/types/auth.types'
import { MEDIC_CONFIGURATION_ROLES } from '../features/medic-configuration/medicAccessRules'
import { CORRIDOR_MANAGEMENT_ROLES } from '../features/corridors/corridorAccessRules'
import { PATIENT_ACCESS_GRANT_ROLES } from '../features/patient-access/patientAccessGrantRules'
import { PATIENT_ACCESS_ROLES } from '../features/patients/patientAccessRules'
import { MEDIC_QUEUE_ROLES } from '../features/queue/queueAccessRules'
import { SPECIALTY_VIEW_ROLES } from '../features/specialties/specialtyAccessRules'
import { USER_ACCOUNT_MANAGEMENT_ROLES } from '../features/users/userRoleHierarchy'
import { ROUTE_PATHS } from './routePaths'

export type NavGroupId = 'clinical' | 'institution'
export type NavItemId =
  | 'medicQueue'
  | 'patients'
  | 'appointments'
  | 'users'
  | 'specialties'
  | 'medicConfiguration'
  | 'corridors'
  | 'patientAccess'
  | 'auditEvents'

export interface NavItem {
  id: NavItemId
  group: NavGroupId
  path: string
  labelKey: string
  descriptionKey: string
  icon: LucideIcon
  /** Who may reach this screen - also what its route guard in `routes.tsx` enforces, so the menu
   * can never offer a screen the guard would then refuse. */
  allowedRoles: readonly Role[]
}

export interface NavGroup {
  id: NavGroupId
  labelKey: string
  items: NavItem[]
}

/** Every top-level screen, in menu order - the single source for the sidebar, the mobile drawer,
 * the home page's quick-access tiles and the route guards. */
export const NAV_ITEMS: readonly NavItem[] = [
  {
    id: 'medicQueue',
    group: 'clinical',
    path: ROUTE_PATHS.medicQueue,
    labelKey: 'queue.medic.navLabel',
    descriptionKey: 'navigation.descriptions.medicQueue',
    icon: DoorOpen,
    allowedRoles: MEDIC_QUEUE_ROLES,
  },
  {
    id: 'patients',
    group: 'clinical',
    path: ROUTE_PATHS.patients,
    labelKey: 'patients.navLabel',
    descriptionKey: 'navigation.descriptions.patients',
    icon: Users,
    allowedRoles: PATIENT_ACCESS_ROLES,
  },
  {
    id: 'appointments',
    group: 'clinical',
    path: ROUTE_PATHS.appointments,
    labelKey: 'appointments.navLabel',
    descriptionKey: 'navigation.descriptions.appointments',
    icon: CalendarDays,
    allowedRoles: APPOINTMENT_ACCESS_ROLES,
  },
  {
    id: 'users',
    group: 'institution',
    path: ROUTE_PATHS.users,
    labelKey: 'users.navLabel',
    descriptionKey: 'navigation.descriptions.users',
    icon: UserCog,
    allowedRoles: USER_ACCOUNT_MANAGEMENT_ROLES,
  },
  {
    id: 'specialties',
    group: 'institution',
    path: ROUTE_PATHS.specialties,
    labelKey: 'specialties.navLabel',
    descriptionKey: 'navigation.descriptions.specialties',
    icon: ClipboardList,
    allowedRoles: SPECIALTY_VIEW_ROLES,
  },
  {
    id: 'medicConfiguration',
    group: 'institution',
    path: ROUTE_PATHS.medicConfiguration,
    labelKey: 'medicConfiguration.navLabel',
    descriptionKey: 'navigation.descriptions.medicConfiguration',
    icon: Stethoscope,
    allowedRoles: MEDIC_CONFIGURATION_ROLES,
  },
  {
    id: 'corridors',
    group: 'institution',
    path: ROUTE_PATHS.corridors,
    labelKey: 'corridors.navLabel',
    descriptionKey: 'navigation.descriptions.corridors',
    icon: Signpost,
    allowedRoles: CORRIDOR_MANAGEMENT_ROLES,
  },
  {
    id: 'patientAccess',
    group: 'institution',
    path: ROUTE_PATHS.patientAccess,
    labelKey: 'patientAccess.navLabel',
    descriptionKey: 'navigation.descriptions.patientAccess',
    icon: ShieldCheck,
    allowedRoles: PATIENT_ACCESS_GRANT_ROLES,
  },
  {
    id: 'auditEvents',
    group: 'institution',
    path: ROUTE_PATHS.auditEvents,
    labelKey: 'auditEvents.navLabel',
    descriptionKey: 'navigation.descriptions.auditEvents',
    icon: ScrollText,
    allowedRoles: AUDIT_EVENT_VIEW_ROLES,
  },
]

const NAV_GROUP_ORDER: readonly NavGroupId[] = ['clinical', 'institution']

const NAV_GROUP_LABEL_KEYS: Record<NavGroupId, string> = {
  clinical: 'navigation.groups.clinical',
  institution: 'navigation.groups.institution',
}

export function getNavItem(navItemId: NavItemId): NavItem {
  const navItem = NAV_ITEMS.find((candidate) => candidate.id === navItemId)
  if (!navItem) {
    throw new Error(`Unknown navigation item: ${navItemId}`)
  }
  return navItem
}

/** The screens `role` may open, in menu order. */
export function getVisibleNavItems(role: Role): NavItem[] {
  return NAV_ITEMS.filter((navItem) => navItem.allowedRoles.includes(role))
}

/** The screens `role` may open, grouped by area - groups with nothing visible are left out. */
export function getVisibleNavGroups(role: Role): NavGroup[] {
  const visibleNavItems = getVisibleNavItems(role)
  return NAV_GROUP_ORDER.map((groupId) => ({
    id: groupId,
    labelKey: NAV_GROUP_LABEL_KEYS[groupId],
    items: visibleNavItems.filter((navItem) => navItem.group === groupId),
  })).filter((navGroup) => navGroup.items.length > 0)
}

/** The nav item whose screen `pathname` belongs to (its own path or anything nested under it). */
export function findNavItemForPath(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((navItem) => pathname === navItem.path || pathname.startsWith(`${navItem.path}/`))
}
