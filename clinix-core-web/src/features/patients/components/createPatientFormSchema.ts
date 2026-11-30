import { z } from 'zod'
import type { useTranslation } from 'react-i18next'
import { MAXIMUM_DOCUMENT_ID_LENGTH, MAXIMUM_FULL_NAME_LENGTH, PHONE_PATTERN } from '../patientsValidationRules'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

function todayAsIsoDate(): string {
  return new Date().toISOString().slice(0, 10)
}

/**
 * Register-patient form validation - mirrors clinix-core-server's `CreatePatientRequestValidator`
 * exactly: a non-empty full name up to 200 characters, a non-empty document id up to 50
 * characters, a date of birth that isn't empty or in the future, and an optional phone that - when
 * given - must pass the same loose sanity format check the backend applies.
 */
export function createPatientFormSchema(t: TranslateFunction) {
  return z.object({
    fullName: z
      .string()
      .trim()
      .min(1, { message: t('patients.create.errors.fullNameRequired') })
      .max(MAXIMUM_FULL_NAME_LENGTH, { message: t('patients.create.errors.fullNameTooLong') }),
    documentId: z
      .string()
      .trim()
      .min(1, { message: t('patients.create.errors.documentIdRequired') })
      .max(MAXIMUM_DOCUMENT_ID_LENGTH, { message: t('patients.create.errors.documentIdTooLong') }),
    dateOfBirth: z
      .string()
      .min(1, { message: t('patients.create.errors.dateOfBirthRequired') })
      .refine((dateOfBirth) => dateOfBirth <= todayAsIsoDate(), {
        message: t('patients.create.errors.dateOfBirthInFuture'),
      }),
    phone: z.string().refine((phone) => phone.trim().length === 0 || PHONE_PATTERN.test(phone.trim()), {
      message: t('patients.create.errors.phoneInvalid'),
    }),
  })
}

export type CreatePatientFormValues = z.infer<ReturnType<typeof createPatientFormSchema>>
