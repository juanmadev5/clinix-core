import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { useCreatePatient } from '../hooks/useCreatePatient'
import { PATIENT_DOCUMENT_ID_ALREADY_REGISTERED_CODE } from '../services/patientErrorCodes'
import type { Patient } from '../types/patients.types'
import { createPatientFormSchema } from './createPatientFormSchema'
import type { CreatePatientFormValues } from './createPatientFormSchema'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

interface CreatePatientFormProps {
  onCreated: (patient: Patient) => void
}

function getTopLevelErrorMessage(error: AppError | null, t: TranslateFunction): string | null {
  if (!error) {
    return null
  }
  if (error.code === PATIENT_DOCUMENT_ID_ALREADY_REGISTERED_CODE) {
    return t('patients.create.errors.documentIdAlreadyRegistered')
  }
  if (error.code === VALIDATION_FAILED_CODE) {
    return t('patients.create.errors.validationFailed')
  }
  return t('patients.create.errors.generic')
}

/**
 * The patient-registration form, rendered for any role that reaches `PatientsPage` - `reception`/
 * `medic`/`special` only, per `patientAccessRules.ts`'s flat role gate, already enforced by this
 * screen's route guard.
 */
export function CreatePatientForm({ onCreated }: CreatePatientFormProps) {
  const { t } = useTranslation()
  const { createPatient, isCreating, createError } = useCreatePatient()
  const schema = useMemo(() => createPatientFormSchema(t), [t])
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreatePatientFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: '', documentId: '', dateOfBirth: '', phone: '' },
  })

  const onSubmit = async (values: CreatePatientFormValues) => {
    const createdPatient = await createPatient(values)
    if (createdPatient) {
      reset()
      onCreated(createdPatient)
    }
  }

  const topLevelErrorMessage = getTopLevelErrorMessage(createError, t)

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="fullName" className="text-sm font-medium text-text">
            {t('patients.create.fullNameLabel')}
          </label>
          <input
            id="fullName"
            type="text"
            autoComplete="name"
            className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
            {...register('fullName')}
          />
          {errors.fullName && (
            <p className="text-sm text-danger" role="alert">
              {errors.fullName.message}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="documentId" className="text-sm font-medium text-text">
            {t('patients.create.documentIdLabel')}
          </label>
          <input
            id="documentId"
            type="text"
            className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
            {...register('documentId')}
          />
          {errors.documentId && (
            <p className="text-sm text-danger" role="alert">
              {errors.documentId.message}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="dateOfBirth" className="text-sm font-medium text-text">
            {t('patients.create.dateOfBirthLabel')}
          </label>
          <input
            id="dateOfBirth"
            type="date"
            className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
            {...register('dateOfBirth')}
          />
          {errors.dateOfBirth && (
            <p className="text-sm text-danger" role="alert">
              {errors.dateOfBirth.message}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="phone" className="text-sm font-medium text-text">
            {t('patients.create.phoneLabel')}
          </label>
          <input
            id="phone"
            type="tel"
            autoComplete="tel"
            className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
            {...register('phone')}
          />
          {errors.phone && (
            <p className="text-sm text-danger" role="alert">
              {errors.phone.message}
            </p>
          )}
        </div>
      </div>

      {topLevelErrorMessage && (
        <p className="text-sm text-danger" role="alert">
          {topLevelErrorMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={isCreating}
        className="self-start rounded-md bg-primary px-4 py-2 font-medium text-on-accent transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isCreating ? t('patients.create.submitting') : t('patients.create.submit')}
      </button>
    </form>
  )
}
