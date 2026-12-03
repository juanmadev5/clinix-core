import { describe, expect, it } from 'vitest'
import type { Role } from '../auth/types/auth.types'
import { canSelectAnyMedic } from './medicAccessRules'

describe('medicAccessRules', () => {
  describe('canSelectAnyMedic', () => {
    describe('given an admin', () => {
      it('then it allows picking any médico - always correct, since an admin session trivially implies clinic mode', () => {
        expect(canSelectAnyMedic('Admin')).toBe(true)
      })
    })

    describe('given a medic', () => {
      it('then it disallows picking any médico - a medic always configures only themselves', () => {
        expect(canSelectAnyMedic('Medic')).toBe(false)
      })
    })

    describe('given any role that can never reach this screen at all', () => {
      it('then it disallows picking any médico', () => {
        const otherRoles: Role[] = ['SysAdmin', 'Special', 'Reception', 'Display']

        for (const role of otherRoles) {
          expect(canSelectAnyMedic(role)).toBe(false)
        }
      })
    })
  })
})
