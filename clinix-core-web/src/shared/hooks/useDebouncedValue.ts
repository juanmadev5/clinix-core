import { useEffect, useState } from 'react'

/** How long typing has to pause before a search-as-you-type query fires - long enough to skip
 * the intermediate keystrokes of a word, short enough to still feel immediate. */
export const SEARCH_DEBOUNCE_MS = 300

/** `value`, but only after it stopped changing for `delayMs` - every change restarts the wait. */
export function useDebouncedValue<TValue>(value: TValue, delayMs: number): TValue {
  const [debouncedValue, setDebouncedValue] = useState(value)

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedValue(value), delayMs)
    return () => window.clearTimeout(timeoutId)
  }, [value, delayMs])

  return debouncedValue
}
