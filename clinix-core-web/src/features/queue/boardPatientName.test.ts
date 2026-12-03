import { describe, expect, it } from 'vitest'
import { formatBoardPatientName } from './boardPatientName'

describe('formatBoardPatientName', () => {
  describe('given a full name with several words', () => {
    it('then it keeps the first word and the initial of the last one', () => {
      // When / Then
      expect(formatBoardPatientName('María José García')).toBe('María G.')
      expect(formatBoardPatientName('  Ada   lovelace ')).toBe('Ada L.')
    })
  })

  describe('given a single-word name', () => {
    it('then it shows that word as is', () => {
      // When / Then
      expect(formatBoardPatientName('Cher')).toBe('Cher')
    })
  })
})
