import type { useTranslation } from 'react-i18next'
import type { DayOfWeek } from './types/medicConfiguration.types'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

const DAY_OF_WEEK_LABEL_KEYS: Record<DayOfWeek, string> = {
  monday: 'medicConfiguration.schedule.days.monday',
  tuesday: 'medicConfiguration.schedule.days.tuesday',
  wednesday: 'medicConfiguration.schedule.days.wednesday',
  thursday: 'medicConfiguration.schedule.days.thursday',
  friday: 'medicConfiguration.schedule.days.friday',
  saturday: 'medicConfiguration.schedule.days.saturday',
  sunday: 'medicConfiguration.schedule.days.sunday',
}

/** The localized display label for a day of week - used by the schedule editor's day picker. */
export function getDayOfWeekLabel(t: TranslateFunction, dayOfWeek: DayOfWeek): string {
  return t(DAY_OF_WEEK_LABEL_KEYS[dayOfWeek])
}
