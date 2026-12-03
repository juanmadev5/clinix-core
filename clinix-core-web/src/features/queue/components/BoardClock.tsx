import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useNow } from '../hooks/useNow'

const TIME_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' }
const DATE_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }

/** A live clock with today's date, in the active UI language. */
export function BoardClock() {
  const { i18n } = useTranslation()
  const now = useNow()
  const timeFormatter = useMemo(() => new Intl.DateTimeFormat(i18n.language, TIME_FORMAT_OPTIONS), [i18n.language])
  const dateFormatter = useMemo(() => new Intl.DateTimeFormat(i18n.language, DATE_FORMAT_OPTIONS), [i18n.language])

  return (
    <div className="flex flex-col items-end">
      <time dateTime={now.toISOString()} className="text-board-heading font-bold tabular-nums">
        {timeFormatter.format(now)}
      </time>
      <span className="text-board-caption text-text-muted first-letter:uppercase">{dateFormatter.format(now)}</span>
    </div>
  )
}
