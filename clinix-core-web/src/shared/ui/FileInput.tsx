import type { ComponentPropsWithRef } from 'react'
import { joinClassNames } from './classNames'
import { useFieldControlProps } from './fieldContext'

/** A native file picker with its "choose file" button styled to match the rest of the controls. */
export function FileInput({ className, ...inputProps }: Omit<ComponentPropsWithRef<'input'>, 'type'>) {
  const fieldControlProps = useFieldControlProps()

  return (
    <input
      type="file"
      {...fieldControlProps}
      {...inputProps}
      className={joinClassNames(
        'min-w-0 rounded-md border border-dashed border-border bg-surface-muted p-2 text-sm text-text-muted focus:outline-2 focus:outline-offset-0 focus:outline-primary aria-invalid:border-danger file:mr-3 file:h-8 file:cursor-pointer file:rounded-md file:border file:border-border file:bg-surface file:px-3 file:text-sm file:font-medium file:text-text',
        className,
      )}
    />
  )
}
