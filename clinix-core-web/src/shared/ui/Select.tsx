import type { ComponentPropsWithRef } from 'react'
import { ChevronDown } from 'lucide-react'
import { joinClassNames } from './classNames'
import { useFieldControlProps } from './fieldContext'
import { FORM_CONTROL_CLASS_NAME } from './interactionStyles'

interface SelectProps extends ComponentPropsWithRef<'select'> {
  /** Applied to the wrapper (the select itself always fills it) - use it for width. */
  className?: string
}

/** A native `<select>` (keyboard/screen-reader behavior for free) with the browser's own arrow
 * replaced by a themed chevron. */
export function Select({ className, children, ...selectProps }: SelectProps) {
  const fieldControlProps = useFieldControlProps()

  return (
    <div className={joinClassNames('relative min-w-0', className)}>
      <select
        {...fieldControlProps}
        {...selectProps}
        className={joinClassNames(FORM_CONTROL_CLASS_NAME, 'h-10 w-full appearance-none truncate pr-9')}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-text-muted"
      />
    </div>
  )
}
