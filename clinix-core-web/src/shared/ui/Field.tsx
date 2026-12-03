import { useId } from 'react'
import type { ReactNode } from 'react'
import { joinClassNames } from './classNames'
import { FieldContext } from './fieldContext'
import type { FieldControlProps } from './fieldContext'

interface FieldProps {
  label: string
  hint?: string
  error?: string
  isRequired?: boolean
  /** Keeps the label for assistive tech only - for a control whose purpose is already obvious from
   * its visual surroundings (e.g. a column header above it). */
  isLabelHidden?: boolean
  className?: string
  /** Exactly one form control (`TextInput`, `Select`, `Textarea`, ...), which picks up the id and
   * ARIA wiring from this field automatically. */
  children: ReactNode
}

/**
 * Label + control + hint + error, wired together: the label targets the control, the control's
 * `aria-describedby` points at the hint and error, and `aria-invalid` is set while there's an error.
 * The required marker sits outside the `<label>` so the label's text stays exactly the field name;
 * the requirement reaches assistive tech through `aria-required` on the control instead.
 */
export function Field({ label, hint, error, isRequired = false, isLabelHidden = false, className, children }: FieldProps) {
  const controlId = useId()
  const hintId = `${controlId}-hint`
  const errorId = `${controlId}-error`

  const describedByIds = [hint && hintId, error && errorId].filter(Boolean).join(' ')
  const controlProps: FieldControlProps = {
    id: controlId,
    'aria-describedby': describedByIds || undefined,
    'aria-invalid': error ? true : undefined,
    'aria-required': isRequired || undefined,
  }

  return (
    <div className={joinClassNames('flex min-w-0 flex-col gap-1.5', className)}>
      <div className={joinClassNames('flex items-baseline gap-1', isLabelHidden && 'sr-only')}>
        <label htmlFor={controlId} className="text-sm font-medium text-text">
          {label}
        </label>
        {isRequired && (
          <span aria-hidden="true" className="text-sm font-medium text-danger">
            *
          </span>
        )}
      </div>
      <FieldContext value={controlProps}>{children}</FieldContext>
      {hint && (
        <p id={hintId} className="text-xs text-text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
