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
