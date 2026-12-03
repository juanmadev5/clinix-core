import { describe, expect, it } from 'vitest'
import { buildPatientClinicalRecordPath, ROUTE_PATHS } from './routePaths'
import { findNavItemForPath, getVisibleNavGroups, getVisibleNavItems } from './navigation'

function toIds(items: { id: string }[]): string[] {
  return items.map((item) => item.id)
}

describe('getVisibleNavItems', () => {
  describe('given a reception session', () => {
    it('then it lists the clinical screens plus the specialty catalog, in menu order', () => {
      // When
      const navItems = getVisibleNavItems('Reception')

      // Then
      expect(toIds(navItems)).toEqual(['patients', 'appointments', 'specialties'])
    })
  })

  describe('given an admin session', () => {
    it('then it lists only institution screens, never clinical ones', () => {
      // When
      const navItems = getVisibleNavItems('Admin')

      // Then
      expect(toIds(navItems)).toEqual(['users', 'specialties', 'medicConfiguration', 'patientAccess', 'auditEvents'])
    })
  })

  describe('given a display session', () => {
    it('then it lists only the waiting-room corridors', () => {
      // When / Then
      expect(toIds(getVisibleNavItems('Display'))).toEqual(['corridors'])
    })
  })
})

describe('getVisibleNavGroups', () => {
  describe('given a medic session', () => {
    it('then it groups the visible screens under clinical and institution', () => {
      // When
      const navGroups = getVisibleNavGroups('Medic')

      // Then
      expect(navGroups.map((navGroup) => ({ id: navGroup.id, items: toIds(navGroup.items) }))).toEqual([
        { id: 'clinical', items: ['medicQueue', 'patients', 'appointments'] },
        { id: 'institution', items: ['users', 'specialties', 'medicConfiguration'] },
      ])
    })
  })

  describe('given a sys_admin session', () => {
    it('then it leaves out the clinical group entirely, since nothing in it is visible', () => {
      // When
      const navGroups = getVisibleNavGroups('SysAdmin')

      // Then
      expect(navGroups.map((navGroup) => navGroup.id)).toEqual(['institution'])
    })
  })

  describe('given a sys_admin session', () => {
    it('then its only screens are account management and the audit trail', () => {
      // When
      const navItems = getVisibleNavItems('SysAdmin')

      // Then
      expect(toIds(navItems)).toEqual(['users', 'auditEvents'])
    })
  })
})

describe('findNavItemForPath', () => {
  describe('given a screen nested under a nav item', () => {
    it('then it resolves to that nav item', () => {
      // When / Then
      expect(findNavItemForPath(buildPatientClinicalRecordPath('patient-1'))?.id).toBe('patients')
      expect(findNavItemForPath(ROUTE_PATHS.appointments)?.id).toBe('appointments')
    })
  })

  describe('given the home page or a path that only shares a prefix', () => {
    it('then it resolves to nothing', () => {
      // When / Then
      expect(findNavItemForPath(ROUTE_PATHS.home)).toBeUndefined()
      expect(findNavItemForPath(`${ROUTE_PATHS.users}-archive`)).toBeUndefined()
    })
  })
})
