import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { Button, Field, FieldSkeleton, FormActions, InlineAlert, Select } from '../../../shared/ui'
import { getRoleLabel } from '../../users/roleLabels'
import { useGranteeOptions } from '../hooks/useGranteeOptions'
import { PATIENT_ACCESS_GRANTEE_ROLES } from '../patientAccessGrantRules'
import {
  PATIENT_ACCESS_GRANT_NOT_ALLOWED_CODE,
  PATIENT_ACCESS_GRANTEE_NOT_ELIGIBLE_CODE,
  PATIENT_NOT_FOUND_CODE,
} from '../services/patientAccessErrorCodes'
import { grantPatientAccessFormSchema } from './grantPatientAccessFormSchema'
import type { GrantPatientAccessFormValues } from './grantPatientAccessFormSchema'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

interface GrantPatientAccessFormProps {
  /** Accounts that already have access - left out of the picker. */
  alreadyGrantedUserIds: ReadonlySet<string>
  onGrant: (granteeUserId: string) => Promise<void>
  isGranting: boolean
  grantError: AppError | null
  onCancel: () => void
}

function getGrantErrorMessage(error: AppError | null, t: TranslateFunction): string | null {
  if (!error) {
    return null
  }
  if (error.code === PATIENT_ACCESS_GRANTEE_NOT_ELIGIBLE_CODE) {
    return t('patientAccess.grant.errors.notEligible')
  }
  if (error.code === PATIENT_ACCESS_GRANT_NOT_ALLOWED_CODE) {
    return t('patientAccess.grant.errors.notAllowed')
  }
  if (error.code === PATIENT_NOT_FOUND_CODE) {
    return t('patientAccess.grant.errors.patientNotFound')
  }
  return t('patientAccess.grant.errors.generic')
}

/** Pick the médico or specialist account to let into this patient's historia clínica - grouped by
 * role, without the accounts that already have access. */
export function GrantPatientAccessForm({
  alreadyGrantedUserIds,
  onGrant,
  isGranting,
  grantError,
  onCancel,
}: GrantPatientAccessFormProps) {
  const { t } = useTranslation()
  const { grantees, isLoading, loadError } = useGranteeOptions()
  const schema = useMemo(() => grantPatientAccessFormSchema(t), [t])
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<GrantPatientAccessFormValues>({ resolver: zodResolver(schema), defaultValues: { granteeUserId: '' } })

  const availableGrantees = grantees.filter((grantee) => !alreadyGrantedUserIds.has(grantee.id))
  const grantErrorMessage = getGrantErrorMessage(grantError, t)

  if (isLoading) {
    return <FieldSkeleton label={t('patientAccess.grant.loadingGrantees')} />
  }

  if (loadError) {
    return <InlineAlert>{t('patientAccess.grant.errors.granteesLoadFailed')}</InlineAlert>
  }

  return (
    <form onSubmit={handleSubmit((values) => onGrant(values.granteeUserId))} noValidate className="flex flex-col gap-5">
      {availableGrantees.length === 0 && <InlineAlert tone="info">{t('patientAccess.grant.noGrantees')}</InlineAlert>}
      {availableGrantees.length > 0 && (
        <Field label={t('patientAccess.grant.granteeLabel')} error={errors.granteeUserId?.message} isRequired>
          <Select {...register('granteeUserId')}>
            <option value="" disabled>
              {t('patientAccess.grant.granteePlaceholder')}
            </option>
            {PATIENT_ACCESS_GRANTEE_ROLES.map((role) => {
              const granteesWithRole = availableGrantees.filter((grantee) => grantee.role === role)
              if (granteesWithRole.length === 0) {
                return null
              }
              return (
                <optgroup key={role} label={getRoleLabel(t, role)}>
                  {granteesWithRole.map((grantee) => (
                    <option key={grantee.id} value={grantee.id}>
                      {grantee.lastName}, {grantee.firstName} ({grantee.email})
                    </option>
                  ))}
                </optgroup>
              )
            })}
          </Select>
        </Field>
      )}

      {grantErrorMessage && <InlineAlert>{grantErrorMessage}</InlineAlert>}

      <FormActions>
        <Button onClick={onCancel}>{t('common.cancel')}</Button>
        <Button
          type="submit"
          variant="primary"
          disabled={availableGrantees.length === 0}
          isLoading={isGranting}
          loadingLabel={t('patientAccess.grant.submitting')}
        >
          {t('patientAccess.grant.submit')}
        </Button>
      </FormActions>
    </form>
  )
}
