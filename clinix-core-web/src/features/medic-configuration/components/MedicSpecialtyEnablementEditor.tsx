import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { useAvailableSpecialties } from '../hooks/useAvailableSpecialties'
import { useMedicSpecialtyEnablements } from '../hooks/useMedicSpecialtyEnablements'
import {
  MEDIC_CONFIGURATION_NOT_ALLOWED_CODE,
  MEDIC_NOT_FOUND_CODE,
  UNKNOWN_SPECIALTY_CODE,
} from '../services/medicConfigurationErrorCodes'
import type { MedicSpecialtyEnablementRecord, SpecialtyEnablement } from '../types/medicConfiguration.types'
import type { Specialty } from '../../specialties/types/specialties.types'
import { medicSpecialtyEnablementFormSchema } from './medicSpecialtyEnablementFormSchema'
import type { MedicSpecialtyEnablementFormValues } from './medicSpecialtyEnablementFormSchema'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

interface MedicSpecialtyEnablementEditorProps {
  medicId: string
}

function toFormRows(
  catalog: Specialty[],
  enablements: MedicSpecialtyEnablementRecord[],
): MedicSpecialtyEnablementFormValues['rows'] {
  return catalog.map((specialty) => {
    const currentEnablement = enablements.find((enablement) => enablement.specialtyId === specialty.id)
    return {
      specialtyId: specialty.id,
      specialtyName: specialty.name,
      enabled: currentEnablement !== undefined,
      durationMinutes: currentEnablement ? String(currentEnablement.consultationDurationMinutes) : '',
    }
  })
}

function toSpecialtyEnablements(rows: MedicSpecialtyEnablementFormValues['rows']): SpecialtyEnablement[] {
  return rows
    .filter((row) => row.enabled)
    .map((row) => ({
      specialtyId: row.specialtyId,
      consultationDurationMinutes: Number(row.durationMinutes),
    }))
}

function getTopLevelErrorMessage(error: AppError | null, t: TranslateFunction): string | null {
  if (!error) {
    return null
  }
  if (error.code === MEDIC_CONFIGURATION_NOT_ALLOWED_CODE) {
    return t('medicConfiguration.specialties.errors.notAllowed')
  }
  if (error.code === MEDIC_NOT_FOUND_CODE) {
    return t('medicConfiguration.specialties.errors.medicNotFound')
  }
  if (error.code === UNKNOWN_SPECIALTY_CODE) {
    return t('medicConfiguration.specialties.errors.unknownSpecialty')
  }
  if (error.code === VALIDATION_FAILED_CODE) {
    return t('medicConfiguration.specialties.errors.validationFailed')
  }
  return t('medicConfiguration.specialties.errors.generic')
}

/**
 * Editable specialty enablement for one médico - full-replace, per the backend's own contract:
 * saving always sends the médico's complete new set of enabled specialties (with each one's own
 * consultation duration), never a single added/removed entry. One row per institution specialty
 * (from `useAvailableSpecialties`), checked when the médico currently has it enabled.
 */
export function MedicSpecialtyEnablementEditor({ medicId }: MedicSpecialtyEnablementEditorProps) {
  const { t } = useTranslation()
  const { specialties: catalog, isLoading: isCatalogLoading, loadError: catalogError } = useAvailableSpecialties()
  const { enablements, isLoading: isEnablementsLoading, loadError: enablementsError, saveEnablements, isSaving, saveError } =
    useMedicSpecialtyEnablements(medicId)
  const schema = useMemo(() => medicSpecialtyEnablementFormSchema(t), [t])
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<MedicSpecialtyEnablementFormValues>({ resolver: zodResolver(schema), defaultValues: { rows: [] } })
  const { fields } = useFieldArray({ control, name: 'rows' })

  useEffect(() => {
    reset({ rows: toFormRows(catalog, enablements) })
  }, [catalog, enablements, reset])

  const onSubmit = async (values: MedicSpecialtyEnablementFormValues) => {
    await saveEnablements(toSpecialtyEnablements(values.rows))
  }

  const topLevelErrorMessage = getTopLevelErrorMessage(saveError, t)
  const isLoading = isCatalogLoading || isEnablementsLoading

  if (isLoading) {
    return <p className="text-sm text-text-muted">{t('medicConfiguration.specialties.loading')}</p>
  }

  if (catalogError || enablementsError) {
    return (
      <p className="text-sm text-danger" role="alert">
        {t('medicConfiguration.specialties.errors.loadFailed')}
      </p>
    )
  }

  if (catalog.length === 0) {
    return <p className="text-sm text-text-muted">{t('medicConfiguration.specialties.noSpecialtiesDefined')}</p>
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-3">
        {fields.map((field, index) => (
          <div key={field.id} className="flex flex-wrap items-end gap-3 rounded-md border border-border p-3">
            <label className="flex items-center gap-2 text-sm font-medium text-text">
              <input type="checkbox" {...register(`rows.${index}.enabled`)} />
              {field.specialtyName}
            </label>

            <div className="flex flex-col gap-1">
              <label htmlFor={`rows.${index}.durationMinutes`} className="text-sm font-medium text-text">
                {t('medicConfiguration.specialties.durationLabel')}
              </label>
              <input
                id={`rows.${index}.durationMinutes`}
                type="number"
                className="w-24 rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
                {...register(`rows.${index}.durationMinutes`)}
              />
              {errors.rows?.[index]?.durationMinutes && (
                <p className="text-sm text-danger" role="alert">
                  {errors.rows[index]?.durationMinutes?.message}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {topLevelErrorMessage && (
        <p className="text-sm text-danger" role="alert">
          {topLevelErrorMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={isSaving}
        className="self-start rounded-md bg-primary px-4 py-2 font-medium text-on-accent transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSaving ? t('medicConfiguration.specialties.saving') : t('medicConfiguration.specialties.save')}
      </button>
    </form>
  )
}
