import { useCallback, useEffect } from 'react'
import { useThemeStore } from './themeStore'
import type { Theme } from './themeStore'

const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)'
/** Matches the `.dark` class the `@custom-variant dark` selector in index.css matches on. */
const DARK_CLASS_NAME = 'dark'

interface UseThemeResult {
  theme: Theme
  toggleTheme: () => void
}

/**
 * Wraps the theme store with the two DOM-facing side effects it needs: reflecting the resolved
 * theme onto <html>'s class list, and - only until the user explicitly toggles it once - staying
 * in sync with a live OS-level `prefers-color-scheme` change.
 */
export function useTheme(): UseThemeResult {
  const theme = useThemeStore((state) => state.theme)
  const hasExplicitPreference = useThemeStore((state) => state.hasExplicitPreference)
  const setExplicitTheme = useThemeStore((state) => state.setExplicitTheme)
  const setSystemTheme = useThemeStore((state) => state.setSystemTheme)

  useEffect(() => {
    document.documentElement.classList.toggle(DARK_CLASS_NAME, theme === 'dark')
  }, [theme])

  useEffect(() => {
    if (hasExplicitPreference) {
      return
    }
    const mediaQuery = window.matchMedia(DARK_MEDIA_QUERY)
    const handleSystemThemeChange = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? 'dark' : 'light')
    }
    mediaQuery.addEventListener('change', handleSystemThemeChange)
    return () => mediaQuery.removeEventListener('change', handleSystemThemeChange)
  }, [hasExplicitPreference, setSystemTheme])

  const toggleTheme = useCallback(() => {
    setExplicitTheme(theme === 'dark' ? 'light' : 'dark')
  }, [theme, setExplicitTheme])

  return { theme, toggleTheme }
}
