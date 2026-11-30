import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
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

type TranslateFunction = ReturnType<typeof useTranslation>['t']

interface MedicScheduleEditorProps {
  medicId: string
}

const DEFAULT_DAY: DayOfWeek = DAYS_OF_WEEK[0]
/** A native `<input type="time">` value is `HH:mm` - this slices off the wire format's seconds
 * (`HH:mm:ss`) to populate it, and `toWireTime` below adds them back on submit. */
const NATIVE_TIME_VALUE_LENGTH = 5

function toTimeInputValue(time: string): string {
  return time.slice(0, NATIVE_TIME_VALUE_LENGTH)
}

function toWireTime(time: string): string {
  return `${time}:00`
}

function toFormBlocks(records: MedicScheduleBlockRecord[]): MedicScheduleFormValues['blocks'] {
  return records.map((record) => ({
    dayOfWeek: record.dayOfWeek,
    startTime: toTimeInputValue(record.startTime),
    endTime: toTimeInputValue(record.endTime),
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

/**
 * Editable weekly schedule for one médico - full-replace, per the backend's own contract: saving
 * always sends the complete new set of blocks, never a single added/removed one. Validation
 * mirrors clinix-core-server's rules exactly (see `medicScheduleFormSchema.ts`).
 */
export function MedicScheduleEditor({ medicId }: MedicScheduleEditorProps) {
  const { t } = useTranslation()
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
    await saveSchedule(toScheduleBlocks(values.blocks))
  }

  const topLevelErrorMessage = getTopLevelErrorMessage(saveError, t)
  const blocksErrorMessage = typeof errors.blocks?.message === 'string' ? errors.blocks.message : null

  if (isLoading) {
    return <p className="text-sm text-text-muted">{t('medicConfiguration.schedule.loading')}</p>
  }

  if (loadError) {
    return (
      <p className="text-sm text-danger" role="alert">
        {t('medicConfiguration.schedule.errors.loadFailed')}
      </p>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-3">
        {fields.map((field, index) => (
          <div key={field.id} className="flex flex-wrap items-end gap-3 rounded-md border border-border p-3">
            <div className="flex flex-col gap-1">
              <label htmlFor={`blocks.${index}.dayOfWeek`} className="text-sm font-medium text-text">
                {t('medicConfiguration.schedule.dayLabel')}
              </label>
              <select
                id={`blocks.${index}.dayOfWeek`}
                className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
                {...register(`blocks.${index}.dayOfWeek`)}
              >
                {DAYS_OF_WEEK.map((day) => (
                  <option key={day} value={day}>
                    {getDayOfWeekLabel(t, day)}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor={`blocks.${index}.startTime`} className="text-sm font-medium text-text">
                {t('medicConfiguration.schedule.startTimeLabel')}
              </label>
              <input
                id={`blocks.${index}.startTime`}
                type="time"
                className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
                {...register(`blocks.${index}.startTime`)}
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor={`blocks.${index}.endTime`} className="text-sm font-medium text-text">
                {t('medicConfiguration.schedule.endTimeLabel')}
              </label>
              <input
                id={`blocks.${index}.endTime`}
                type="time"
                className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
                {...register(`blocks.${index}.endTime`)}
              />
              {errors.blocks?.[index]?.endTime && (
                <p className="text-sm text-danger" role="alert">
                  {errors.blocks[index]?.endTime?.message}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => remove(index)}
              className="rounded-md border border-danger px-3 py-1.5 text-sm font-medium text-danger transition-colors hover:bg-danger hover:text-on-accent"
            >
              {t('medicConfiguration.schedule.removeBlock')}
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => append({ dayOfWeek: DEFAULT_DAY, startTime: '', endTime: '' })}
        className="self-start rounded-md border border-border px-3 py-1.5 text-sm font-medium text-text transition-colors hover:bg-background"
      >
        {t('medicConfiguration.schedule.addBlock')}
      </button>

      {blocksErrorMessage && (
        <p className="text-sm text-danger" role="alert">
          {blocksErrorMessage}
        </p>
      )}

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
        {isSaving ? t('medicConfiguration.schedule.saving') : t('medicConfiguration.schedule.save')}
      </button>
    </form>
  )
}
