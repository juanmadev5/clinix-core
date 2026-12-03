import type { ComponentPropsWithRef } from 'react'
import { joinClassNames } from './classNames'
import { useFieldControlProps } from './fieldContext'
import { FORM_CONTROL_CLASS_NAME } from './interactionStyles'

export function Textarea({ className, ...textareaProps }: ComponentPropsWithRef<'textarea'>) {
  const fieldControlProps = useFieldControlProps()

  return (
    <textarea
      {...fieldControlProps}
      {...textareaProps}
      className={joinClassNames(FORM_CONTROL_CLASS_NAME, 'min-h-24 resize-y py-2 leading-relaxed', className)}
    />
  )
}
