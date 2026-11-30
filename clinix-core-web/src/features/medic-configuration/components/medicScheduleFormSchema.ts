import { z } from 'zod'
import type { useTranslation } from 'react-i18next'
import { hasOverlappingScheduleBlocks, isStartBeforeEnd } from '../scheduleValidation'
import { DAYS_OF_WEEK } from '../types/medicConfiguration.types'
import type { DayOfWeek } from '../types/medicConfiguration.types'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

/**
 * Médico schedule form validation - mirrors clinix-core-server's `MedicSchedulesController`
 * rules exactly: each block's start time must be strictly before its end time, and no two blocks
 * on the same day may overlap (see `scheduleValidation.ts`). An empty `blocks` array is valid
 * (clears the médico's schedule), matching the backend's own documented behavior.
 */
export function medicScheduleFormSchema(t: TranslateFunction) {
  return z
    .object({
      blocks: z.array(
        z.object({
          dayOfWeek: z.enum(DAYS_OF_WEEK as [DayOfWeek, ...DayOfWeek[]]),
          startTime: z.string().min(1, { message: t('medicConfiguration.schedule.errors.timeRequired') }),
          endTime: z.string().min(1, { message: t('medicConfiguration.schedule.errors.timeRequired') }),
        }),
      ),
    })
    .superRefine((values, ctx) => {
      values.blocks.forEach((block, index) => {
        if (block.startTime && block.endTime && !isStartBeforeEnd(block.startTime, block.endTime)) {
          ctx.addIssue({
            code: 'custom',
            message: t('medicConfiguration.schedule.errors.startBeforeEnd'),
            path: ['blocks', index, 'endTime'],
          })
        }
      })

      if (hasOverlappingScheduleBlocks(values.blocks)) {
        ctx.addIssue({
          code: 'custom',
          message: t('medicConfiguration.schedule.errors.overlap'),
          path: ['blocks'],
        })
      }
    })
}

export type MedicScheduleFormValues = z.infer<ReturnType<typeof medicScheduleFormSchema>>
