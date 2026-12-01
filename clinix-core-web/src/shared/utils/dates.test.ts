import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { todayAsIsoDate } from './dates'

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
