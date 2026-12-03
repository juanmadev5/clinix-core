import { useEffect, useEffectEvent } from 'react'

/** Calls `callback` every `intervalMs` while `isEnabled` - always the latest `callback`, without
 * restarting the timer when it changes. */
export function useInterval(callback: () => void, intervalMs: number, isEnabled = true): void {
  const onTick = useEffectEvent(callback)

  useEffect(() => {
    if (!isEnabled) {
      return
    }
    const intervalId = setInterval(() => onTick(), intervalMs)
    return () => clearInterval(intervalId)
  }, [intervalMs, isEnabled])
}
