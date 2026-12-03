import { Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { getIconButtonClassName } from '../ui/buttonStyles'
import { useTheme } from './useTheme'

/**
 * Manual light/dark toggle - a real `switch`-role control whose accessible name is a localized
 * label (also its tooltip), never the icon alone. Persists the user's explicit choice via
 * useTheme/themeStore; before that choice exists, the resolved theme keeps following the OS
 * preference.
 */
export function ThemeToggle() {
  const { t } = useTranslation()
  const { theme, toggleTheme } = useTheme()
  const isDarkMode = theme === 'dark'

  let label = t('theme.switchToDark')
  let Icon = Moon
  if (isDarkMode) {
    label = t('theme.switchToLight')
    Icon = Sun
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDarkMode}
      aria-label={label}
      title={label}
      onClick={toggleTheme}
      className={getIconButtonClassName({ variant: 'ghost', size: 'md' })}
    >
      <Icon aria-hidden="true" className="size-4" />
    </button>
  )
}
