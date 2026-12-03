import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useFieldArray, useForm } from 'react-hook-form'
import type { FieldArrayWithId } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import {
  Button,
  FormActions,
  IconButton,
  InlineAlert,
  PanelBody,
  TableSkeleton,
  TextInput,
  useShowToast,
} from '../../../shared/ui'
import { toHourMinute } from '../../../shared/utils/dates'
import { getDayOfWeekLabel } from '../dayOfWeekLabels'
import { useMedicSchedule } from '../hooks/useMedicSchedule'
import {
  MEDIC_CONFIGURATION_NOT_ALLOWED_CODE,
  MEDIC_NOT_FOUND_CODE,
  SCHEDULE_BLOCK_OVERLAP_CODE,
} from '../services/medicConfigurationErrorCodes'
import { DAYS_OF_WEEK } from '../types/medicConfiguration.types'
import type { DayOfWeek, MedicScheduleBlockRecord, ScheduleBlock } from '../types/medicConfiguration.types'
import { medicScheduleFormSchema } from './medicScheduleFormSchema'
import type { MedicScheduleFormValues } from './medicScheduleFormSchema'

const SCHEDULE_COLUMN_COUNT = 3

type TranslateFunction = ReturnType<typeof useTranslation>['t']

interface MedicScheduleEditorProps {
  medicId: string
}

/** A native `<input type="time">` value is `HH:mm` - `toHourMinute` slices off the wire format's
 * seconds (`HH:mm:ss`) to populate it, and this adds them back on submit. */
function toWireTime(time: string): string {
  return `${time}:00`
}

function toFormBlocks(records: MedicScheduleBlockRecord[]): MedicScheduleFormValues['blocks'] {
  return records.map((record) => ({
    dayOfWeek: record.dayOfWeek,
    startTime: toHourMinute(record.startTime),
    endTime: toHourMinute(record.endTime),
  }))
}

function toScheduleBlocks(values: MedicScheduleFormValues['blocks']): ScheduleBlock[] {
  return values.map((value) => ({
    dayOfWeek: value.dayOfWeek,
    startTime: toWireTime(value.startTime),
    endTime: toWireTime(value.endTime),
  }))
}

function getTopLevelErrorMessage(error: AppError | null, t: TranslateFunction): string | null {
  if (!error) {
    return null
  }
  if (error.code === MEDIC_CONFIGURATION_NOT_ALLOWED_CODE) {
    return t('medicConfiguration.schedule.errors.notAllowed')
  }
  if (error.code === MEDIC_NOT_FOUND_CODE) {
    return t('medicConfiguration.schedule.errors.medicNotFound')
  }
  if (error.code === SCHEDULE_BLOCK_OVERLAP_CODE) {
    return t('medicConfiguration.schedule.errors.overlap')
  }
  if (error.code === VALIDATION_FAILED_CODE) {
    return t('medicConfiguration.schedule.errors.validationFailed')
  }
  return t('medicConfiguration.schedule.errors.generic')
}

interface IndexedScheduleField {
  field: FieldArrayWithId<MedicScheduleFormValues, 'blocks'>
  index: number
}

/** The form's blocks for one day, each paired with its index in the flat field array - the form
 * stays one flat list (the backend's full-replace payload shape), only the rendering is per day. */
function getDayFields(
  fields: FieldArrayWithId<MedicScheduleFormValues, 'blocks'>[],
  dayOfWeek: DayOfWeek,
): IndexedScheduleField[] {
  return fields
    .map((field, index) => ({ field, index }))
    .filter((indexedField) => indexedField.field.dayOfWeek === dayOfWeek)
}

/**
 * Editable weekly schedule for one médico, laid out as one row per day with that day's time
 * ranges - full-replace, per the backend's own contract: saving always sends the complete new set
 * of blocks, never a single added/removed one. Validation mirrors clinix-core-server's rules
 * exactly (see `medicScheduleFormSchema.ts`).
 */
export function MedicScheduleEditor({ medicId }: MedicScheduleEditorProps) {
  const { t } = useTranslation()
  const showToast = useShowToast()
  const { blocks, isLoading, loadError, saveSchedule, isSaving, saveError } = useMedicSchedule(medicId)
  const schema = useMemo(() => medicScheduleFormSchema(t), [t])
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<MedicScheduleFormValues>({ resolver: zodResolver(schema), defaultValues: { blocks: [] } })
  const { fields, append, remove } = useFieldArray({ control, name: 'blocks' })

  useEffect(() => {
    reset({ blocks: toFormBlocks(blocks) })
  }, [blocks, reset])

  const onSubmit = async (values: MedicScheduleFormValues) => {
    const savedBlocks = await saveSchedule(toScheduleBlocks(values.blocks))
    if (savedBlocks) {
      showToast(t('medicConfiguration.schedule.saved'))
    }
  }

  const topLevelErrorMessage = getTopLevelErrorMessage(saveError, t)
  const blocksErrorMessage = typeof errors.blocks?.message === 'string' ? errors.blocks.message : null

  if (isLoading) {
    return <TableSkeleton label={t('medicConfiguration.schedule.loading')} columnCount={SCHEDULE_COLUMN_COUNT} rowCount={DAYS_OF_WEEK.length} />
  }

  if (loadError) {
    return (
      <PanelBody>
        <InlineAlert>{t('medicConfiguration.schedule.errors.loadFailed')}</InlineAlert>
      </PanelBody>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <ul className="divide-y divide-border">
        {DAYS_OF_WEEK.map((dayOfWeek) => {
          const dayLabel = getDayOfWeekLabel(t, dayOfWeek)
          const dayFields = getDayFields(fields, dayOfWeek)
          return (
            <li key={dayOfWeek} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:gap-6 sm:px-5">
              <div className="flex items-center justify-between gap-3 sm:h-10 sm:w-40 sm:shrink-0">
                <span className="text-sm font-semibold text-text">{dayLabel}</span>
                <IconButton
                  icon={Plus}
                  label={t('medicConfiguration.schedule.addBlockForDay', { day: dayLabel })}
                  variant="secondary"
                  size="sm"
                  onClick={() => append({ dayOfWeek, startTime: '', endTime: '' })}
                />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                {dayFields.length === 0 && (
                  <p className="text-sm text-text-muted sm:flex sm:h-10 sm:items-center">
                    {t('medicConfiguration.schedule.noBlocks')}
                  </p>
                )}
                {dayFields.map(({ field, index }) => {
                  const blockErrors = errors.blocks?.[index]
                  const blockErrorMessage = blockErrors?.startTime?.message ?? blockErrors?.endTime?.message
                  return (
                    <div key={field.id} className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <input type="hidden" {...register(`blocks.${index}.dayOfWeek`)} />
                        <TextInput
                          type="time"
                          aria-label={t('medicConfiguration.schedule.startTimeLabelForDay', { day: dayLabel })}
                          aria-invalid={blockErrors?.startTime ? true : undefined}
                          className="flex-1 sm:w-32 sm:flex-none"
                          {...register(`blocks.${index}.startTime`)}
                        />
                        <span aria-hidden="true" className="text-text-muted">
                          –
                        </span>
                        <TextInput
                          type="time"
                          aria-label={t('medicConfiguration.schedule.endTimeLabelForDay', { day: dayLabel })}
                          aria-invalid={blockErrors?.endTime ? true : undefined}
                          className="flex-1 sm:w-32 sm:flex-none"
                          {...register(`blocks.${index}.endTime`)}
                        />
                        <IconButton
                          icon={Trash2}
                          label={t('medicConfiguration.schedule.removeBlockForDay', { day: dayLabel })}
                          variant="dangerGhost"
                          size="sm"
                          onClick={() => remove(index)}
                        />
                      </div>
                      {blockErrorMessage && (
                        <p role="alert" className="text-sm text-danger">
                          {blockErrorMessage}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            </li>
          )
        })}
      </ul>

      <div className="flex flex-col gap-3 border-t border-border bg-surface-muted px-4 py-3 sm:px-5">
        {blocksErrorMessage && <InlineAlert>{blocksErrorMessage}</InlineAlert>}
        {topLevelErrorMessage && <InlineAlert>{topLevelErrorMessage}</InlineAlert>}
        <FormActions>
          <Button type="submit" variant="primary" isLoading={isSaving} loadingLabel={t('medicConfiguration.schedule.saving')}>
            {t('medicConfiguration.schedule.save')}
          </Button>
        </FormActions>
      </div>
    </form>
  )
}
