import type { ComponentPropsWithRef } from 'react'
import { joinClassNames } from './classNames'
import { useFieldControlProps } from './fieldContext'
import { FORM_CONTROL_CLASS_NAME } from './interactionStyles'

/** A styled `<input>` - also used for `date`/`time`/`number`/`email`/`password` types, which need no
 * different treatment. `ref` is a plain prop in React 19, so React Hook Form's `register()` spreads
 * straight onto it. Stretches to its `Field`'s width; give it a width class when used standalone. */
export function TextInput({ className, ...inputProps }: ComponentPropsWithRef<'input'>) {
  const fieldControlProps = useFieldControlProps()

  return (
    <input
      {...fieldControlProps}
      {...inputProps}
      className={joinClassNames(FORM_CONTROL_CLASS_NAME, 'h-10 min-w-0', className)}
    />
  )
}
