import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { Button, Field, FormActions, InlineAlert, TextInput } from '../../../shared/ui'
import { VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { useCreatePatient } from '../hooks/useCreatePatient'
import { PATIENT_DOCUMENT_ID_ALREADY_REGISTERED_CODE } from '../services/patientErrorCodes'
import type { Patient } from '../types/patients.types'
import { createPatientFormSchema } from './createPatientFormSchema'
import type { CreatePatientFormValues } from './createPatientFormSchema'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

interface CreatePatientFormProps {
  onCreated: (patient: Patient) => void
  /** When given, offers a "Cancel" button next to submit (e.g. to close the dialog it's in). */
  onCancel?: () => void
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
export function CreatePatientForm({ onCreated, onCancel }: CreatePatientFormProps) {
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
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label={t('patients.create.fullNameLabel')}
          error={errors.fullName?.message}
          isRequired
          className="sm:col-span-2"
        >
          <TextInput type="text" autoComplete="name" {...register('fullName')} />
        </Field>
        <Field label={t('patients.create.documentIdLabel')} error={errors.documentId?.message} isRequired>
          <TextInput type="text" {...register('documentId')} />
        </Field>
        <Field label={t('patients.create.dateOfBirthLabel')} error={errors.dateOfBirth?.message} isRequired>
          <TextInput type="date" {...register('dateOfBirth')} />
        </Field>
        <Field label={t('patients.create.phoneLabel')} error={errors.phone?.message} className="sm:col-span-2">
          <TextInput type="tel" autoComplete="tel" {...register('phone')} />
        </Field>
      </div>

      {topLevelErrorMessage && <InlineAlert>{topLevelErrorMessage}</InlineAlert>}

      <FormActions>
        {onCancel && <Button onClick={onCancel}>{t('common.cancel')}</Button>}
        <Button type="submit" variant="primary" isLoading={isCreating} loadingLabel={t('patients.create.submitting')}>
          {t('patients.create.submit')}
        </Button>
      </FormActions>
    </form>
  )
}
