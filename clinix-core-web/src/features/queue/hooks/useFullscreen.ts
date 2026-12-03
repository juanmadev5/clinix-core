import { useCallback, useEffect, useState } from 'react'
import { logger } from '../../../shared/lib/logger'

interface UseFullscreenResult {
  isSupported: boolean
  isFullscreen: boolean
  toggleFullscreen: () => void
}

/** The whole page in and out of the browser's fullscreen mode (Fullscreen API), tracking changes
 * made outside this control too (e.g. Esc). */
export function useFullscreen(): UseFullscreenResult {
  const [isSupported] = useState(() => typeof document !== 'undefined' && document.fullscreenEnabled === true)
  const [isFullscreen, setIsFullscreen] = useState(() => typeof document !== 'undefined' && document.fullscreenElement !== null)

  useEffect(() => {
    const handleFullscreenChange = () => setIsFullscreen(document.fullscreenElement !== null)
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  const toggleFullscreen = useCallback(() => {
    const request = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
    request.catch((error: unknown) => logger.warn('Toggling fullscreen failed', error))
  }, [])

  return { isSupported, isFullscreen, toggleFullscreen }
}
