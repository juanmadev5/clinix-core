import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo } from 'react'
import { ClipboardList } from 'lucide-react'
import { useFieldArray, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import {
  Button,
  Checkbox,
  EmptyState,
  FormActions,
  InlineAlert,
  PanelBody,
  TableSkeleton,
  TextInput,
  useShowToast,
} from '../../../shared/ui'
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

const SPECIALTY_ENABLEMENT_COLUMN_COUNT = 2
const SPECIALTY_ENABLEMENT_PLACEHOLDER_ROW_COUNT = 3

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
 * (from `useAvailableSpecialties`), checked when the médico currently has it enabled, with that
 * specialty's consultation length beside it.
 */
export function MedicSpecialtyEnablementEditor({ medicId }: MedicSpecialtyEnablementEditorProps) {
  const { t } = useTranslation()
  const showToast = useShowToast()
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
    const savedEnablements = await saveEnablements(toSpecialtyEnablements(values.rows))
    if (savedEnablements) {
      showToast(t('medicConfiguration.specialties.saved'))
    }
  }

  const topLevelErrorMessage = getTopLevelErrorMessage(saveError, t)
  const isLoading = isCatalogLoading || isEnablementsLoading

  if (isLoading) {
    return <TableSkeleton label={t('medicConfiguration.specialties.loading')} columnCount={SPECIALTY_ENABLEMENT_COLUMN_COUNT} rowCount={SPECIALTY_ENABLEMENT_PLACEHOLDER_ROW_COUNT} />
  }

  if (catalogError || enablementsError) {
    return (
      <PanelBody>
        <InlineAlert>{t('medicConfiguration.specialties.errors.loadFailed')}</InlineAlert>
      </PanelBody>
    )
  }

  if (catalog.length === 0) {
    return <EmptyState icon={ClipboardList} title={t('medicConfiguration.specialties.noSpecialtiesDefined')} />
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div
        aria-hidden="true"
        className="hidden justify-between border-b border-border bg-surface-muted px-5 py-2.5 text-xs font-semibold tracking-wide text-text-muted uppercase sm:flex"
      >
        <span>{t('medicConfiguration.specialties.specialtyColumnLabel')}</span>
        <span>{t('medicConfiguration.specialties.durationLabel')}</span>
      </div>
      <ul className="divide-y divide-border">
        {fields.map((field, index) => {
          const durationErrorMessage = errors.rows?.[index]?.durationMinutes?.message
          return (
            <li key={field.id} className="flex flex-col gap-2 px-4 py-3 sm:px-5">
              <div className="flex items-center justify-between gap-4">
                <Checkbox label={field.specialtyName} {...register(`rows.${index}.enabled`)} />
                <div className="flex shrink-0 items-center gap-2">
                  <TextInput
                    type="number"
                    inputMode="numeric"
                    aria-label={t('medicConfiguration.specialties.durationLabelFor', { specialty: field.specialtyName })}
                    aria-invalid={durationErrorMessage ? true : undefined}
                    className="w-20 text-right tabular-nums"
                    {...register(`rows.${index}.durationMinutes`)}
                  />
                  <span className="text-sm text-text-muted">{t('medicConfiguration.specialties.minutesUnit')}</span>
                </div>
              </div>
              {durationErrorMessage && (
                <p role="alert" className="text-sm text-danger sm:text-right">
                  {durationErrorMessage}
                </p>
              )}
            </li>
          )
        })}
      </ul>

      <div className="flex flex-col gap-3 border-t border-border bg-surface-muted px-4 py-3 sm:px-5">
        {topLevelErrorMessage && <InlineAlert>{topLevelErrorMessage}</InlineAlert>}
        <FormActions>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSaving}
            loadingLabel={t('medicConfiguration.specialties.saving')}
          >
            {t('medicConfiguration.specialties.save')}
          </Button>
        </FormActions>
      </div>
    </form>
  )
}
