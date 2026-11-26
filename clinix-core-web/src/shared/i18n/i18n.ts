import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import commonEn from '../../locales/en/common.json'
import commonEs from '../../locales/es/common.json'

export const DEFAULT_LANGUAGE = 'es'

// Spanish is this project's primary language; English ships from day one too since
// multi-language support is a project-owner-confirmed requirement from the start, even though
// there's no language switcher UI yet.
void i18n.use(initReactI18next).init({
  resources: {
    es: { common: commonEs },
    en: { common: commonEn },
  },
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  ns: ['common'],
  defaultNS: 'common',
  interpolation: {
    escapeValue: false,
  },
})

export default i18n
