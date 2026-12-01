const DATE_PART_PAD_LENGTH = 2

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
