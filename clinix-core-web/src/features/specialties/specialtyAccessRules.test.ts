import { describe, expect, it } from 'vitest'
import type { Role } from '../auth/types/auth.types'
import { canCreateSpecialty } from './specialtyAccessRules'

describe('specialtyAccessRules', () => {
  describe('canCreateSpecialty', () => {
    describe('given an admin', () => {
      it('then it allows the create action - always correct, since an admin session trivially implies clinic mode', () => {
        expect(canCreateSpecialty('Admin')).toBe(true)
      })
    })

    describe('given a medic', () => {
      it('then it allows the create action - the server still enforces the real mode-derived rule', () => {
        expect(canCreateSpecialty('Medic')).toBe(true)
      })
    })

    describe('given any role that can never create a specialty', () => {
      it('then it disallows the create action', () => {
        const neverCreatingRoles: Role[] = ['SysAdmin', 'Special', 'Reception', 'Display']

        for (const role of neverCreatingRoles) {
          expect(canCreateSpecialty(role)).toBe(false)
        }
      })
    })
  })
})
