import { describe, expect, it } from 'vitest'
import type { Role } from '../auth/types/auth.types'
import {
  canActOnRole,
  getCreatableRoles,
  getListRoleFilterOptions,
  requiresStepUpReauthentication,
} from './userRoleHierarchy'

describe('userRoleHierarchy', () => {
  describe('canActOnRole', () => {
    describe('given sys_admin acting on admin or medic', () => {
      it('then it allows both', () => {
        expect(canActOnRole('SysAdmin', 'Admin')).toBe(true)
        expect(canActOnRole('SysAdmin', 'Medic')).toBe(true)
      })
    })

    describe('given sys_admin acting on reception, display, or special', () => {
      it('then it disallows all of them', () => {
        expect(canActOnRole('SysAdmin', 'Reception')).toBe(false)
        expect(canActOnRole('SysAdmin', 'Display')).toBe(false)
        expect(canActOnRole('SysAdmin', 'Special')).toBe(false)
      })
    })

    describe('given admin acting on admin, medic, reception, or display', () => {
      it('then it allows all of them', () => {
        expect(canActOnRole('Admin', 'Admin')).toBe(true)
        expect(canActOnRole('Admin', 'Medic')).toBe(true)
        expect(canActOnRole('Admin', 'Reception')).toBe(true)
        expect(canActOnRole('Admin', 'Display')).toBe(true)
      })
    })

    describe('given admin acting on sys_admin or special', () => {
      it('then it disallows both', () => {
        expect(canActOnRole('Admin', 'SysAdmin')).toBe(false)
        expect(canActOnRole('Admin', 'Special')).toBe(false)
      })
    })

    describe('given medic acting on special', () => {
      it('then it allows it', () => {
        expect(canActOnRole('Medic', 'Special')).toBe(true)
      })
    })

    describe('given medic acting on any role other than special', () => {
      it('then it disallows all of them', () => {
        expect(canActOnRole('Medic', 'SysAdmin')).toBe(false)
        expect(canActOnRole('Medic', 'Admin')).toBe(false)
        expect(canActOnRole('Medic', 'Medic')).toBe(false)
        expect(canActOnRole('Medic', 'Reception')).toBe(false)
        expect(canActOnRole('Medic', 'Display')).toBe(false)
      })
    })

    describe('given reception, display, or special acting on anyone', () => {
      it('then it never allows it - these roles can never manage an account', () => {
        const neverActingRoles: Role[] = ['Reception', 'Display', 'Special']
        const everyRole: Role[] = ['SysAdmin', 'Admin', 'Medic', 'Special', 'Reception', 'Display']

        for (const actingRole of neverActingRoles) {
          for (const targetRole of everyRole) {
            expect(canActOnRole(actingRole, targetRole)).toBe(false)
          }
        }
      })
    })
  })

  describe('getCreatableRoles', () => {
    describe('given sys_admin', () => {
      it('then it returns admin and medic', () => {
        expect(getCreatableRoles('SysAdmin')).toEqual(['Admin', 'Medic'])
      })
    })

    describe('given admin', () => {
      it('then it returns admin, medic, reception, and display', () => {
        expect(getCreatableRoles('Admin')).toEqual(['Admin', 'Medic', 'Reception', 'Display'])
      })
    })

    describe('given medic', () => {
      it('then it returns only special', () => {
        expect(getCreatableRoles('Medic')).toEqual(['Special'])
      })
    })

    describe('given a role that can never create an account', () => {
      it('then it returns an empty list', () => {
        expect(getCreatableRoles('Special')).toEqual([])
        expect(getCreatableRoles('Reception')).toEqual([])
        expect(getCreatableRoles('Display')).toEqual([])
      })
    })
  })

  describe('requiresStepUpReauthentication', () => {
    describe('given an admin acting on another admin', () => {
      it('then it requires step-up re-authentication', () => {
        expect(requiresStepUpReauthentication('Admin', 'Admin')).toBe(true)
      })
    })

    describe('given an admin acting on a medic, reception, or display', () => {
      it('then it never requires step-up re-authentication', () => {
        expect(requiresStepUpReauthentication('Admin', 'Medic')).toBe(false)
        expect(requiresStepUpReauthentication('Admin', 'Reception')).toBe(false)
        expect(requiresStepUpReauthentication('Admin', 'Display')).toBe(false)
      })
    })

    describe('given sys_admin or medic acting on anyone', () => {
      it('then it never requires step-up re-authentication', () => {
        expect(requiresStepUpReauthentication('SysAdmin', 'Admin')).toBe(false)
        expect(requiresStepUpReauthentication('SysAdmin', 'Medic')).toBe(false)
        expect(requiresStepUpReauthentication('Medic', 'Special')).toBe(false)
      })
    })
  })

  describe('getListRoleFilterOptions', () => {
    describe('given admin', () => {
      it('then it returns every role, since admin sees every account unrestricted', () => {
        expect(getListRoleFilterOptions('Admin')).toEqual([
          'SysAdmin',
          'Admin',
          'Medic',
          'Special',
          'Reception',
          'Display',
        ])
      })
    })

    describe('given sys_admin', () => {
      it('then it returns only admin and medic, the only roles it could ever have created', () => {
        expect(getListRoleFilterOptions('SysAdmin')).toEqual(['Admin', 'Medic'])
      })
    })

    describe('given medic', () => {
      it('then it returns no options, since a medic only ever sees its own special accounts', () => {
        expect(getListRoleFilterOptions('Medic')).toEqual([])
      })
    })

    describe('given a role that can never list accounts at all', () => {
      it('then it returns no options', () => {
        expect(getListRoleFilterOptions('Reception')).toEqual([])
        expect(getListRoleFilterOptions('Display')).toEqual([])
        expect(getListRoleFilterOptions('Special')).toEqual([])
      })
    })
  })
})
