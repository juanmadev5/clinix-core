import { createContext, useContext } from 'react'

/** The ARIA wiring a `Field` hands down to the one form control it wraps, so the control never has
 * to repeat the label/hint/error ids itself. */
export interface FieldControlProps {
  id: string
  'aria-describedby'?: string
  'aria-invalid'?: true
  'aria-required'?: true
}

export const FieldContext = createContext<FieldControlProps | null>(null)

/** The wiring from the enclosing `Field`, or `null` for a control used on its own (which then
 * carries its own `aria-label`). */
export function useFieldControlProps(): FieldControlProps | null {
  return useContext(FieldContext)
}
