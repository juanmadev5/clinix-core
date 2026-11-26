import { describe, expect, it } from 'vitest'
import { isAppError } from '../../../shared/errors/AppError'
import { VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { INVALID_CREDENTIALS_CODE } from './authErrorCodes'
import { MockAuthService } from './mockAuthService'

describe('MockAuthService', () => {
  describe('given a known, active account and its correct password', () => {
    describe('when login is called', () => {
      it('then it resolves with that account\'s email, role, and an access token', async () => {
        // Given
        const service = new MockAuthService()

        // When
        const session = await service.login({ email: 'medic@clinixcore.test', password: 'Medic123!' })

        // Then
        expect(session.user).toEqual({ email: 'medic@clinixcore.test', role: 'Medic' })
        expect(session.accessToken).toBeTruthy()
      })
    })
  })

  describe('given an email that matches no account', () => {
    describe('when login is called', () => {
      it('then it rejects with the INVALID_CREDENTIALS AppError', async () => {
        // Given
        const service = new MockAuthService()

        // When / Then
        await expect(
          service.login({ email: 'unknown@clinixcore.test', password: 'whatever123' }),
        ).rejects.toMatchObject({ code: INVALID_CREDENTIALS_CODE, status: 401 })
      })
    })
  })

  describe('given a known account with the wrong password', () => {
    describe('when login is called', () => {
      it('then it rejects with the exact same INVALID_CREDENTIALS AppError shape as an unknown email', async () => {
        // Given
        const service = new MockAuthService()

        // When
        const unknownEmailResult = service
          .login({ email: 'unknown@clinixcore.test', password: 'whatever123' })
          .catch((error: unknown) => error)
        const wrongPasswordResult = service
          .login({ email: 'medic@clinixcore.test', password: 'wrong-password' })
          .catch((error: unknown) => error)
        const [unknownEmailError, wrongPasswordError] = await Promise.all([
          unknownEmailResult,
          wrongPasswordResult,
        ])

        // Then
        expect(unknownEmailError).toEqual(wrongPasswordError)
      })
    })
  })

  describe('given a deactivated account with its correct password', () => {
    describe('when login is called', () => {
      it('then it rejects with the same INVALID_CREDENTIALS AppError, never revealing the account is deactivated', async () => {
        // Given
        const service = new MockAuthService()

        // When / Then
        await expect(
          service.login({ email: 'inactive@clinixcore.test', password: 'Inactive123!' }),
        ).rejects.toMatchObject({ code: INVALID_CREDENTIALS_CODE, status: 401 })
      })
    })
  })

  describe('given an empty password', () => {
    describe('when login is called', () => {
      it('then it rejects with a VALIDATION_FAILED AppError naming the password field', async () => {
        // Given
        const service = new MockAuthService()

        // When
        const result = await service
          .login({ email: 'medic@clinixcore.test', password: '' })
          .catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(VALIDATION_FAILED_CODE)
          expect(result.status).toBe(400)
          expect(result.fieldErrors).toEqual(
            expect.arrayContaining([expect.objectContaining({ field: 'password' })]),
          )
        }
      })
    })
  })
})
