import type { ScheduleBlock } from './types/medicConfiguration.types'

// Mirrors clinix-core-server's MedicSchedulesController validation rules exactly: a block's
// startTime must be strictly before its endTime, and no two blocks on the same day may overlap -
// two blocks that are merely back-to-back (one starts exactly when the other ends) are not
// considered overlapping. Both functions below assume every time string shares the same `HH:mm`
// (or `HH:mm:ss`) zero-padded format, so a plain lexicographic string comparison is equivalent to
// comparing the actual times of day.

export function isStartBeforeEnd(startTime: string, endTime: string): boolean {
  return startTime < endTime
}

function doBlocksOverlap(first: ScheduleBlock, second: ScheduleBlock): boolean {
  if (first.dayOfWeek !== second.dayOfWeek) {
    return false
  }
  return first.startTime < second.endTime && second.startTime < first.endTime
}

/** Whether any two blocks in `blocks` overlap on the same day - checks every pair, since a
 * médico's schedule realistically never has enough blocks for this to be a performance concern. */
export function hasOverlappingScheduleBlocks(blocks: ScheduleBlock[]): boolean {
  for (let firstIndex = 0; firstIndex < blocks.length; firstIndex++) {
    for (let secondIndex = firstIndex + 1; secondIndex < blocks.length; secondIndex++) {
      if (doBlocksOverlap(blocks[firstIndex], blocks[secondIndex])) {
        return true
      }
    }
  }
  return false
}
