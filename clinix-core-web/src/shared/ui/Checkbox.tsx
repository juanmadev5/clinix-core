import type { ComponentPropsWithRef, ReactNode } from 'react'
import { joinClassNames } from './classNames'

interface CheckboxProps extends Omit<ComponentPropsWithRef<'input'>, 'type'> {
  label: ReactNode
}

/** A native checkbox inside its own `<label>`, so the whole label is the click target - at least
 * 40px tall below `sm` to stay a comfortable tap target. */
export function Checkbox({ label, className, ...inputProps }: CheckboxProps) {
  return (
    <label
      className={joinClassNames(
        'inline-flex min-h-10 cursor-pointer items-center gap-3 text-sm font-medium text-text sm:min-h-8',
        className,
      )}
    >
      <input
        type="checkbox"
        className="size-4 shrink-0 cursor-pointer accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        {...inputProps}
      />
      <span>{label}</span>
    </label>
  )
}
