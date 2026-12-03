import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useSpeechAnnouncer, VOICE_ANNOUNCEMENTS_STORAGE_KEY } from './useSpeechAnnouncer'

class FakeUtterance {
  text: string
  lang = ''
  voice: SpeechSynthesisVoice | null = null
  onerror: ((event: { error: string }) => void) | null = null
  constructor(text: string) {
    this.text = text
  }
}

const SPANISH_VOICE = { lang: 'es-AR', default: false, name: 'Español' } as SpeechSynthesisVoice
const ENGLISH_VOICE = { lang: 'en-US', default: true, name: 'English' } as SpeechSynthesisVoice

const speechSynthesisMock = {
  speak: vi.fn(),
  cancel: vi.fn(),
  getVoices: vi.fn(() => [ENGLISH_VOICE, SPANISH_VOICE]),
}

function spokenUtterances(): FakeUtterance[] {
  return speechSynthesisMock.speak.mock.calls.map(([utterance]) => utterance as FakeUtterance)
}

describe('useSpeechAnnouncer', () => {
  beforeEach(() => {
    sessionStorage.clear()
    speechSynthesisMock.speak.mockReset()
    speechSynthesisMock.cancel.mockReset()
    vi.stubGlobal('speechSynthesis', speechSynthesisMock)
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  describe('given announcements have not been enabled yet', () => {
    it('then it asks for activation and announces nothing', () => {
      // Given
      const { result } = renderHook(() => useSpeechAnnouncer('es'))

      // When
      act(() => result.current.announce('Ada Lovelace, consultorio 12'))

      // Then
      expect(result.current.needsActivation).toBe(true)
      expect(speechSynthesisMock.speak).not.toHaveBeenCalled()
    })
  })

  describe('given the user enables announcements', () => {
    it('then it speaks the confirmation right away, remembers it for the tab and stops asking', () => {
      // Given
      const { result } = renderHook(() => useSpeechAnnouncer('es'))

      // When
      act(() => result.current.enable('Anuncios activados'))

      // Then
      expect(spokenUtterances().map((utterance) => utterance.text)).toEqual(['Anuncios activados'])
      expect(sessionStorage.getItem(VOICE_ANNOUNCEMENTS_STORAGE_KEY)).toBe('enabled')
      expect(result.current.needsActivation).toBe(false)
      expect(result.current.isEnabled).toBe(true)
    })

    it('then consecutive announcements are queued in order without cancelling one another', () => {
      // Given
      const { result } = renderHook(() => useSpeechAnnouncer('es'))
      act(() => result.current.enable('Anuncios activados'))

      // When
      act(() => {
        result.current.announce('Ada Lovelace, consultorio 12')
        result.current.announce('Alan Turing, consultorio 4')
      })

      // Then
      expect(spokenUtterances().map((utterance) => utterance.text)).toEqual([
        'Anuncios activados',
        'Ada Lovelace, consultorio 12',
        'Alan Turing, consultorio 4',
      ])
      expect(speechSynthesisMock.cancel).not.toHaveBeenCalled()
    })

    it('then it speaks in the active language with a voice matching it', () => {
      // Given
      const { result } = renderHook(() => useSpeechAnnouncer('es'))
      act(() => result.current.enable('Anuncios activados'))

      // When
      act(() => result.current.announce('Ada Lovelace, consultorio 12'))

      // Then
      const utterance = spokenUtterances().at(-1)
      expect(utterance?.lang).toBe('es')
      expect(utterance?.voice).toBe(SPANISH_VOICE)
    })
  })

  describe('given the tab already enabled announcements before a reload', () => {
    it('then it starts enabled, but asks again if the browser refuses to speak without a new gesture', () => {
      // Given
      sessionStorage.setItem(VOICE_ANNOUNCEMENTS_STORAGE_KEY, 'enabled')
      const { result } = renderHook(() => useSpeechAnnouncer('en'))
      expect(result.current.needsActivation).toBe(false)
      act(() => result.current.announce('Ada Lovelace, consulting room 12'))

      // When
      act(() => spokenUtterances()[0].onerror?.({ error: 'not-allowed' }))

      // Then
      expect(result.current.needsActivation).toBe(true)
      expect(sessionStorage.getItem(VOICE_ANNOUNCEMENTS_STORAGE_KEY)).toBeNull()
    })
  })

  describe('given the user dismisses the prompt', () => {
    it('then it stops asking and never speaks', () => {
      // Given
      const { result } = renderHook(() => useSpeechAnnouncer('es'))

      // When
      act(() => result.current.dismiss())
      act(() => result.current.announce('Ada Lovelace, consultorio 12'))

      // Then
      expect(result.current.needsActivation).toBe(false)
      expect(speechSynthesisMock.speak).not.toHaveBeenCalled()
    })
  })
})
