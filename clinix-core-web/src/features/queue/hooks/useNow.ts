import { useState } from 'react'
import { useInterval } from './useInterval'

const CLOCK_TICK_MS = 1_000

/** The current time, re-read every second - for a live clock. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date())
  useInterval(() => setNow(new Date()), CLOCK_TICK_MS)
  return now
}
