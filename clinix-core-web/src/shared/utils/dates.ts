const DATE_PART_PAD_LENGTH = 2

const DATE_TIME_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = { dateStyle: 'short', timeStyle: 'short' }

/**
 * Formats an ISO 8601 timestamp (e.g. a backend `created_at`) as a localized date + time in the
 * browser's own timezone, using the given locale (normally the active i18n language) - so a
 * timestamp column reads naturally in whichever language the UI is in.
 */
export function formatDateTime(isoDateTime: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, DATE_TIME_FORMAT_OPTIONS).format(new Date(isoDateTime))
}

/**
 * Today's date in the browser's own local timezone, as an ISO `YYYY-MM-DD` string. Built from
 * `Date`'s local getters rather than `toISOString()`, which reports the UTC date instead - in a
 * negative-UTC-offset timezone that would push "today" to tomorrow during local evening hours.
 */
export function todayAsIsoDate(): string {
  const now = new Date()
  const year = String(now.getFullYear())
  const month = String(now.getMonth() + 1).padStart(DATE_PART_PAD_LENGTH, '0')
  const day = String(now.getDate()).padStart(DATE_PART_PAD_LENGTH, '0')
  return `${year}-${month}-${day}`
}

const DATE_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeZone: 'UTC' }
const HOUR_MINUTE_LENGTH = 5

/**
 * Formats a calendar date (`YYYY-MM-DD`, e.g. a date of birth or an appointment day) for display
 * in the given locale. Parsed and formatted in UTC on purpose: a date-only ISO string parses as
 * UTC midnight, so formatting it in the browser's own timezone would show the previous day
 * anywhere west of UTC.
 */
export function formatDate(isoDate: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, DATE_FORMAT_OPTIONS).format(new Date(isoDate))
}

/** Trims a wire-format time of day (`HH:mm:ss`) to the `HH:mm` people read and native time inputs
 * expect. */
export function toHourMinute(timeOfDay: string): string {
  return timeOfDay.slice(0, HOUR_MINUTE_LENGTH)
}

/**
 * Whole years elapsed from a calendar date (`YYYY-MM-DD`, e.g. a date of birth) to `today` (same
 * format, defaulting to the browser's local today) - compared as calendar dates, never through
 * `Date` arithmetic, so neither timezones nor leap years shift a birthday by a day.
 */
export function calculateAgeInYears(isoDate: string, today: string = todayAsIsoDate()): number {
  const yearDifference = readIsoYear(today) - readIsoYear(isoDate)
  const hasHadAnniversaryThisYear = readIsoMonthDay(today) >= readIsoMonthDay(isoDate)
  if (hasHadAnniversaryThisYear) {
    return yearDifference
  }
  return yearDifference - 1
}

const ISO_YEAR_LENGTH = 4
const ISO_MONTH_DAY_START = 5

function readIsoYear(isoDate: string): number {
  return Number(isoDate.slice(0, ISO_YEAR_LENGTH))
}

/** `MM-DD` - zero-padded, so plain string comparison orders it chronologically. */
function readIsoMonthDay(isoDate: string): string {
  return isoDate.slice(ISO_MONTH_DAY_START)
}

/** Converts a native `<input type="datetime-local">` value (`YYYY-MM-DDTHH:mm`, the browser's own
 * local time) into the absolute ISO 8601 instant an API filter expects. */
export function localDateTimeToIsoInstant(localDateTime: string): string {
  return new Date(localDateTime).toISOString()
}
