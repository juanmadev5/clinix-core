import { useCallback, useState } from 'react'

/** Per-tab memory of the user's answer to "enable voice announcements?" - per tab, not per
 * browser, so every new waiting-room screen asks again. */
export const VOICE_ANNOUNCEMENTS_STORAGE_KEY = 'clinix-core-voice-announcements'

type VoiceAnnouncementPreference = 'enabled' | 'dismissed'

/** What a browser reports when it refuses to speak without a prior user gesture on the page (e.g.
 * after a reload, even though the preference survived it in sessionStorage). */
const NOT_ALLOWED_SPEECH_ERROR = 'not-allowed'

function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
}

function readStoredPreference(): VoiceAnnouncementPreference | null {
  const storedValue = sessionStorage.getItem(VOICE_ANNOUNCEMENTS_STORAGE_KEY)
  if (storedValue === 'enabled' || storedValue === 'dismissed') {
    return storedValue
  }
  return null
}

/** The installed voice that best matches `language` (`es`, `en`): an exact tag match first, then
 * any regional variant (`es-AR`, `es-ES`...), preferring the platform's default among equals.
 * `undefined` leaves the choice to the browser, guided by the utterance's own `lang`. */
function pickVoice(voices: SpeechSynthesisVoice[], language: string): SpeechSynthesisVoice | undefined {
  const normalizedLanguage = language.toLowerCase()
  const matchingVoices = voices.filter((voice) => {
    const voiceLanguage = voice.lang.toLowerCase()
    return voiceLanguage === normalizedLanguage || voiceLanguage.startsWith(`${normalizedLanguage}-`)
  })
  return (
    matchingVoices.find((voice) => voice.lang.toLowerCase() === normalizedLanguage) ??
    matchingVoices.find((voice) => voice.default) ??
    matchingVoices[0]
  )
}

interface UseSpeechAnnouncerResult {
  isSupported: boolean
  isEnabled: boolean
  /** True while the user hasn't answered yet - the screen shows its "enable" prompt. */
  needsActivation: boolean
  /** Must be called from a user gesture (a click): browsers only allow speech after one. Speaks
   * `confirmationText` right away, which is what unlocks speech for the rest of the session. */
  enable: (confirmationText: string) => void
  dismiss: () => void
  /** Queues `text` behind anything still being spoken - announcements never overlap or cut each
   * other off. A no-op until enabled. */
  announce: (text: string) => void
}

/**
 * Text-to-speech announcements through the Web Speech API, in the voice matching `language` (the
 * active UI language). Off until the user explicitly enables it (a browser requirement, too); if
 * the browser still refuses to speak - e.g. the tab was reloaded, so the earlier gesture no longer
 * counts - the preference is cleared so the prompt comes back.
 */
export function useSpeechAnnouncer(language: string): UseSpeechAnnouncerResult {
  const [isSupported] = useState(isSpeechSynthesisSupported)
  const [preference, setPreference] = useState<VoiceAnnouncementPreference | null>(() =>
    isSpeechSynthesisSupported() ? readStoredPreference() : null,
  )

  const storePreference = useCallback((nextPreference: VoiceAnnouncementPreference | null) => {
    if (nextPreference === null) {
      sessionStorage.removeItem(VOICE_ANNOUNCEMENTS_STORAGE_KEY)
    } else {
      sessionStorage.setItem(VOICE_ANNOUNCEMENTS_STORAGE_KEY, nextPreference)
    }
    setPreference(nextPreference)
  }, [])

  const speak = useCallback(
    (text: string) => {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = language
      const voice = pickVoice(window.speechSynthesis.getVoices(), language)
      if (voice) {
        utterance.voice = voice
      }
      utterance.onerror = (event) => {
        if (event.error === NOT_ALLOWED_SPEECH_ERROR) {
          storePreference(null)
        }
      }
      // `speak` appends to the browser's own utterance queue, so consecutive announcements play
      // one after another - never `cancel()` here, which would cut off the one being spoken.
      window.speechSynthesis.speak(utterance)
    },
    [language, storePreference],
  )

  const enable = useCallback(
    (confirmationText: string) => {
      if (!isSupported) {
        return
      }
      storePreference('enabled')
      speak(confirmationText)
    },
    [isSupported, speak, storePreference],
  )

  const dismiss = useCallback(() => storePreference('dismissed'), [storePreference])

  const isEnabled = isSupported && preference === 'enabled'

  const announce = useCallback(
    (text: string) => {
      if (isEnabled) {
        speak(text)
      }
    },
    [isEnabled, speak],
  )

  return { isSupported, isEnabled, needsActivation: isSupported && preference === null, enable, dismiss, announce }
}
