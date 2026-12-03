import { useEffect } from 'react'

/** The class `shared/theme/useTheme.ts` toggles on <html> - the design tokens' dark values are
 * declared on it, so it has to be the root element, not a wrapper. */
const DARK_CLASS_NAME = 'dark'

/** Puts the page in the dark theme while the calling screen is mounted, restoring the user's own
 * theme afterwards - for the waiting-room board, which is dark regardless of the signed-in user's
 * preference (a lit-up white TV in a waiting room is glaring and harder to read from afar). */
export function useForcedDarkTheme(): void {
  useEffect(() => {
    const rootClassList = document.documentElement.classList
    const wasDark = rootClassList.contains(DARK_CLASS_NAME)
    rootClassList.add(DARK_CLASS_NAME)
    return () => {
      if (!wasDark) {
        rootClassList.remove(DARK_CLASS_NAME)
      }
    }
  }, [])
}
