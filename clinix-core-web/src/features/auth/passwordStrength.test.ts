import { describe, expect, it } from 'vitest'
import { getPasswordStrength } from './passwordStrength'

describe('getPasswordStrength', () => {
  describe('given a password shorter than the minimum length', () => {
    it('then it is weak regardless of its character variety', () => {
      // When / Then
      expect(getPasswordStrength('Ab1!')).toBe('weak')
    })
  })

  describe('given a minimum-length password using only lowercase letters', () => {
    it('then it is weak', () => {
      // When / Then
      expect(getPasswordStrength('abcdefgh')).toBe('weak')
    })
  })

  describe('given a minimum-length password mixing case and digits', () => {
    it('then it is fair', () => {
      // When / Then
      expect(getPasswordStrength('Abcdefg1')).toBe('fair')
    })
  })

  describe('given a long password mixing case, digits and symbols', () => {
    it('then it is strong', () => {
      // When / Then
      expect(getPasswordStrength('Correct-Horse-9')).toBe('strong')
    })
  })
})
