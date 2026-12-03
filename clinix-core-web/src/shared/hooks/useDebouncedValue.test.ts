import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDebouncedValue } from './useDebouncedValue'

const DELAY_MS = 300

describe('useDebouncedValue', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('given the value changes several times within the delay', () => {
    it('then it only settles on the last value once the delay has passed without changes', () => {
      // Given
      const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value, DELAY_MS), {
        initialProps: { value: '' },
      })

      // When
      rerender({ value: 'a' })
      act(() => {
        vi.advanceTimersByTime(DELAY_MS - 1)
      })
      rerender({ value: 'ad' })
      act(() => {
        vi.advanceTimersByTime(DELAY_MS - 1)
      })

      // Then
      expect(result.current).toBe('')
      act(() => {
        vi.advanceTimersByTime(1)
      })
      expect(result.current).toBe('ad')
    })
  })
})
