import type { ReactNode } from 'react'
import { joinClassNames } from './classNames'

interface FormActionsProps {
  align?: 'start' | 'end'
  children: ReactNode
}

/** A form's button row: full-width and stacked (primary on top) on phones, inline from `sm` up. */
export function FormActions({ align = 'end', children }: FormActionsProps) {
  return (
    <div
      className={joinClassNames(
        'flex flex-col-reverse gap-2 pt-1 *:w-full sm:flex-row sm:*:w-auto',
        align === 'end' && 'sm:justify-end',
      )}
    >
      {children}
    </div>
  )
}
