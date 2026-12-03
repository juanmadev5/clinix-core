import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { Search } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { RATE_LIMIT_EXCEEDED_CODE, VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { Button, Field, InlineAlert, TextInput } from '../../../shared/ui'
import { MAXIMUM_DOCUMENT_ID_LENGTH } from '../../patients/patientsValidationRules'
import { PATIENT_NOT_FOUND_CODE } from '../services/patientAccessErrorCodes'
import { patientLookupFormSchema } from './patientLookupFormSchema'
import type { PatientLookupFormValues } from './patientLookupFormSchema'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

interface PatientLookupFormProps {
  onLookup: (documentId: string) => Promise<void>
  isLookingUp: boolean
  lookupError: AppError | null
}

function getLookupErrorMessage(error: AppError | null, t: TranslateFunction): string | null {
  if (!error) {
    return null
  }
  if (error.code === PATIENT_NOT_FOUND_CODE) {
    return t('patientAccess.lookup.errors.notFound')
  }
  if (error.code === RATE_LIMIT_EXCEEDED_CODE) {
    return t('patientAccess.lookup.errors.rateLimited')
  }
  if (error.code === VALIDATION_FAILED_CODE) {
    return t('patientAccess.lookup.errors.documentIdTooLong', { max: MAXIMUM_DOCUMENT_ID_LENGTH })
  }
  return t('patientAccess.lookup.errors.generic')
}

/** Find one patient by their exact document id - the admin's only way to reach a patient. A rate
 * limit answer reads as "wait a moment", not as a failure, since it's the expected brake on
 * guessing document ids. */
export function PatientLookupForm({ onLookup, isLookingUp, lookupError }: PatientLookupFormProps) {
  const { t } = useTranslation()
  const schema = useMemo(() => patientLookupFormSchema(t), [t])
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PatientLookupFormValues>({ resolver: zodResolver(schema), defaultValues: { documentId: '' } })

  const lookupErrorMessage = getLookupErrorMessage(lookupError, t)
  const isRateLimited = lookupError?.code === RATE_LIMIT_EXCEEDED_CODE

  return (
    <form onSubmit={handleSubmit((values) => onLookup(values.documentId))} noValidate className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <Field
          label={t('patientAccess.lookup.documentIdLabel')}
          hint={t('patientAccess.lookup.documentIdHint')}
          error={errors.documentId?.message}
          className="sm:max-w-sm sm:flex-1"
        >
          <TextInput autoComplete="off" maxLength={MAXIMUM_DOCUMENT_ID_LENGTH} {...register('documentId')} />
        </Field>
        <Button
          type="submit"
          variant="primary"
          icon={Search}
          isLoading={isLookingUp}
          loadingLabel={t('patientAccess.lookup.submitting')}
          className="sm:mt-6.5"
        >
          {t('patientAccess.lookup.submit')}
        </Button>
      </div>
      {lookupErrorMessage && (
        <InlineAlert tone={isRateLimited ? 'warning' : 'danger'}>{lookupErrorMessage}</InlineAlert>
      )}
    </form>
  )
}
