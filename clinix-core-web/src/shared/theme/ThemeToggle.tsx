import { useTranslation } from 'react-i18next'
import { useTheme } from './useTheme'

/**
 * Manual light/dark toggle - a real `switch`-role control with a visible, localized label
 * (never an icon-only control), so its accessible name never depends on an icon alone. Persists
 * the user's explicit choice via useTheme/themeStore; before that choice exists, the resolved
 * theme keeps following the OS preference.
 */
export function ThemeToggle() {
  const { t } = useTranslation()
  const { theme, toggleTheme } = useTheme()
  const isDarkMode = theme === 'dark'
  const label = isDarkMode ? t('theme.switchToLight') : t('theme.switchToDark')

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDarkMode}
      aria-label={label}
      onClick={toggleTheme}
      className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-text transition-colors hover:bg-background focus:outline-2 focus:outline-primary"
    >
      {label}
    </button>
  )
}
