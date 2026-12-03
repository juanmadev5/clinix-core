import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { calculateAgeInYears, formatDate, todayAsIsoDate, toHourMinute } from './dates'

// Forces a fixed negative-UTC-offset timezone (UTC-3, matching Argentina/Paraguay) for this suite,
// regardless of whatever timezone the machine actually running the test is in - without it, the
// UTC-vs-local-day bug this test exists to catch would only reproduce on a negative-offset host.
const NEGATIVE_UTC_OFFSET_TIMEZONE = 'America/Argentina/Buenos_Aires'

describe('todayAsIsoDate', () => {
  beforeEach(() => {
    vi.stubEnv('TZ', NEGATIVE_UTC_OFFSET_TIMEZONE)
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  describe('given the local time is late evening, already past midnight in UTC', () => {
    describe('when todayAsIsoDate is called', () => {
      it('then it returns the local calendar date, not the UTC one', () => {
        // Given
        // 23:30 local time (UTC-3) on March 10th is already 02:30 UTC on March 11th.
        vi.setSystemTime(new Date('2026-03-11T02:30:00.000Z'))

        // When
        const result = todayAsIsoDate()

        // Then
        expect(result).toBe('2026-03-10')
        expect(result).not.toBe('2026-03-11')
      })
    })
  })
})

describe('formatDate', () => {
  beforeEach(() => {
    vi.stubEnv('TZ', NEGATIVE_UTC_OFFSET_TIMEZONE)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  describe('given a calendar date and a host timezone behind UTC', () => {
    describe('when it is formatted', () => {
      it('then it shows that same calendar day, not the previous one', () => {
        // When
        const result = formatDate('1990-01-15', 'en')

        // Then
        expect(result).toBe('Jan 15, 1990')
      })
    })
  })
})

describe('toHourMinute', () => {
  describe('given a wire-format time of day with seconds', () => {
    it('then it returns just the hours and minutes', () => {
      // When / Then
      expect(toHourMinute('09:30:00')).toBe('09:30')
    })
  })
})

describe('calculateAgeInYears', () => {
  describe('given today is the day before the birthday', () => {
    it('then the birthday year is not counted yet', () => {
      // When / Then
      expect(calculateAgeInYears('1990-06-15', '2026-06-14')).toBe(35)
    })
  })

  describe('given today is the birthday itself', () => {
    it('then the new year is counted', () => {
      // When / Then
      expect(calculateAgeInYears('1990-06-15', '2026-06-15')).toBe(36)
    })
  })

  describe('given a 29 February birthday in a non-leap year', () => {
    it('then the year is counted from 1 March on', () => {
      // When / Then
      expect(calculateAgeInYears('2000-02-29', '2026-02-28')).toBe(25)
      expect(calculateAgeInYears('2000-02-29', '2026-03-01')).toBe(26)
    })
  })
})
