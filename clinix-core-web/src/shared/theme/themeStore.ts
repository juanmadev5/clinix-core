import { create } from 'zustand'

export type Theme = 'light' | 'dark'

/** Must match the literal used by index.html's inline bootstrap script, which can't import this
 * module (it runs before any JS bundle, to apply the right theme class before first paint and
 * avoid a flash of the wrong theme). */
export const THEME_STORAGE_KEY = 'clinix-core-theme'

const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)'

function readStoredTheme(): Theme | null {
  const storedValue = localStorage.getItem(THEME_STORAGE_KEY)
  if (storedValue === 'light' || storedValue === 'dark') {
    return storedValue
  }
  return null
}

function readSystemTheme(): Theme {
  return window.matchMedia(DARK_MEDIA_QUERY).matches ? 'dark' : 'light'
}

interface ThemeStoreState {
  theme: Theme
  /** Whether the signed-in user ever actually used the toggle - while this stays false, the
   * resolved theme keeps following the OS preference live (see useTheme.ts's media-query
   * listener), per this app's "respect prefers-color-scheme as the default until overridden"
   * requirement. */
  hasExplicitPreference: boolean
  /** Sets the theme as the user's own explicit, persisted choice. */
  setExplicitTheme: (theme: Theme) => void
  /** Updates the resolved theme to follow a live OS preference change, without marking it as an
   * explicit user choice. */
  setSystemTheme: (theme: Theme) => void
}

const initialStoredTheme = readStoredTheme()

export const useThemeStore = create<ThemeStoreState>((set) => ({
  theme: initialStoredTheme ?? readSystemTheme(),
  hasExplicitPreference: initialStoredTheme !== null,
  setExplicitTheme: (theme) => {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
    set({ theme, hasExplicitPreference: true })
  },
  setSystemTheme: (theme) => set({ theme }),
}))
