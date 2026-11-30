import { describe, expect, it } from 'vitest'
import { hasOverlappingScheduleBlocks, isStartBeforeEnd } from './scheduleValidation'
import type { ScheduleBlock } from './types/medicConfiguration.types'

function block(dayOfWeek: ScheduleBlock['dayOfWeek'], startTime: string, endTime: string): ScheduleBlock {
  return { dayOfWeek, startTime, endTime }
}

describe('scheduleValidation', () => {
  describe('isStartBeforeEnd', () => {
    describe('given a start time strictly before the end time', () => {
      it('then it returns true', () => {
        expect(isStartBeforeEnd('09:00', '13:00')).toBe(true)
      })
    })

    describe('given a start time equal to the end time', () => {
      it('then it returns false', () => {
        expect(isStartBeforeEnd('09:00', '09:00')).toBe(false)
      })
    })

    describe('given a start time after the end time', () => {
      it('then it returns false', () => {
        expect(isStartBeforeEnd('14:00', '09:00')).toBe(false)
      })
    })
  })

  describe('hasOverlappingScheduleBlocks', () => {
    describe('given two blocks on different days at the same hours', () => {
      it('then it reports no overlap', () => {
        const blocks = [block('monday', '09:00', '13:00'), block('tuesday', '09:00', '13:00')]

        expect(hasOverlappingScheduleBlocks(blocks)).toBe(false)
      })
    })

    describe('given two blocks on the same day that are merely back-to-back', () => {
      it('then it reports no overlap - one starting exactly when the other ends is not an overlap', () => {
        const blocks = [block('monday', '09:00', '13:00'), block('monday', '13:00', '17:00')]

        expect(hasOverlappingScheduleBlocks(blocks)).toBe(false)
      })
    })

    describe('given two blocks on the same day that genuinely overlap', () => {
      it('then it reports an overlap', () => {
        const blocks = [block('monday', '09:00', '13:00'), block('monday', '12:00', '17:00')]

        expect(hasOverlappingScheduleBlocks(blocks)).toBe(true)
      })
    })

    describe('given one block on the same day fully contained within another', () => {
      it('then it reports an overlap', () => {
        const blocks = [block('monday', '09:00', '17:00'), block('monday', '10:00', '11:00')]

        expect(hasOverlappingScheduleBlocks(blocks)).toBe(true)
      })
    })

    describe('given a single block, or no blocks at all', () => {
      it('then it reports no overlap', () => {
        expect(hasOverlappingScheduleBlocks([])).toBe(false)
        expect(hasOverlappingScheduleBlocks([block('monday', '09:00', '13:00')])).toBe(false)
      })
    })
  })
})
