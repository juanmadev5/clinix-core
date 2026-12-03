import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import commonEn from '../../locales/en/common.json'
import commonEs from '../../locales/es/common.json'

export const SUPPORTED_LANGUAGES = ['es', 'en'] as const
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number]

export const DEFAULT_LANGUAGE: SupportedLanguage = 'es'

/** Where the user's explicit language choice is remembered across visits. */
export const LANGUAGE_STORAGE_KEY = 'clinix-core-language'

export function isSupportedLanguage(value: string | null): value is SupportedLanguage {
  return SUPPORTED_LANGUAGES.some((language) => language === value)
}

/** False when this module is evaluated outside a browser (e.g. by Node-environment tests that
 * still load the shared i18n setup) - there's no storage or document to touch there. */
const IS_BROWSER = typeof window !== 'undefined'

function readStoredLanguage(): SupportedLanguage | null {
  if (!IS_BROWSER) {
    return null
  }
  const storedValue = localStorage.getItem(LANGUAGE_STORAGE_KEY)
  if (isSupportedLanguage(storedValue)) {
    return storedValue
  }
  return null
}

// Keeps <html lang> in sync with the active language, so screen readers pick the right voice and
// the browser hyphenates/spell-checks in the right language.
i18n.on('languageChanged', (language) => {
  if (IS_BROWSER) {
    document.documentElement.lang = language
  }
})

// Spanish is this project's primary language; English ships from day one too since
// multi-language support is a project-owner-confirmed requirement from the start.
void i18n.use(initReactI18next).init({
  resources: {
    es: { common: commonEs },
    en: { common: commonEn },
  },
  lng: readStoredLanguage() ?? DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  ns: ['common'],
  defaultNS: 'common',
  interpolation: {
    escapeValue: false,
  },
})

/** Switches the UI language and remembers it as the user's explicit choice. */
export function changeLanguage(language: SupportedLanguage): void {
  localStorage.setItem(LANGUAGE_STORAGE_KEY, language)
  void i18n.changeLanguage(language)
}

export default i18n
