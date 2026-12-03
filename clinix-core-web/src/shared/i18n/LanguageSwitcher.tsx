import { useTranslation } from 'react-i18next'
import { joinClassNames } from '../ui/classNames'
import { FOCUS_RING_CLASS_NAME } from '../ui/interactionStyles'
import { changeLanguage, SUPPORTED_LANGUAGES } from './i18n'
import type { SupportedLanguage } from './i18n'

const ACTIVE_OPTION_CLASS_NAME = 'bg-primary-subtle text-primary'
const INACTIVE_OPTION_CLASS_NAME = 'text-text-muted hover:bg-surface-muted hover:text-text'

function getOptionClassName(isActive: boolean): string {
  if (isActive) {
    return ACTIVE_OPTION_CLASS_NAME
  }
  return INACTIVE_OPTION_CLASS_NAME
}

/**
 * A compact segmented ES/EN control. Each option's accessible name is the language's own name
 * ("Español", "English" - always written in that language, whatever the UI language is), which
 * still contains the visible short code. `lang` on each option lets a screen reader pronounce it
 * correctly.
 */
export function LanguageSwitcher() {
  const { t, i18n } = useTranslation()

  return (
    <div role="group" aria-label={t('language.label')} className="flex rounded-md border border-border p-0.5">
      {SUPPORTED_LANGUAGES.map((language: SupportedLanguage) => {
        const isActive = i18n.language === language
        return (
          <button
            key={language}
            type="button"
            lang={language}
            aria-pressed={isActive}
            aria-label={t(`language.options.${language}.name`)}
            onClick={() => changeLanguage(language)}
            className={joinClassNames(
              'h-9 min-w-9 rounded px-2 text-xs font-semibold tracking-wide transition-colors sm:h-7',
              getOptionClassName(isActive),
              FOCUS_RING_CLASS_NAME,
            )}
          >
            {t(`language.options.${language}.short`)}
          </button>
        )
      })}
    </div>
  )
}
