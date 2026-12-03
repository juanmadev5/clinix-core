import { joinClassNames } from './classNames'
import { FOCUS_RING_CLASS_NAME } from './interactionStyles'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dangerGhost'
export type ButtonSize = 'sm' | 'md'

const BASE_CLASS_NAME = joinClassNames(
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-60',
  FOCUS_RING_CLASS_NAME,
)

const VARIANT_CLASS_NAMES: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-accent hover:bg-primary/90',
  secondary: 'border border-border bg-surface text-text hover:bg-surface-muted',
  ghost: 'text-text hover:bg-surface-muted',
  danger: 'bg-danger text-on-accent hover:bg-danger/95',
  dangerGhost: 'text-danger hover:bg-danger-subtle',
}

/** `sm` stays a 40px tap target below the `sm` breakpoint and only tightens to 32px from there up,
 * where a pointer is the norm and dense table rows matter more. */
const SIZE_CLASS_NAMES: Record<ButtonSize, string> = {
  sm: 'h-10 px-3 text-sm sm:h-8',
  md: 'h-10 px-4 text-sm',
}

const ICON_ONLY_SIZE_CLASS_NAMES: Record<ButtonSize, string> = {
  sm: 'size-10 sm:size-8',
  md: 'size-10',
}

interface ButtonStyleOptions {
  variant: ButtonVariant
  size: ButtonSize
}

/** The class list for anything that should look like a button - exported on its own so a router
 * `Link` can wear the exact same styling as a `Button` without being one. */
export function getButtonClassName({ variant, size }: ButtonStyleOptions): string {
  return joinClassNames(BASE_CLASS_NAME, VARIANT_CLASS_NAMES[variant], SIZE_CLASS_NAMES[size])
}

export function getIconButtonClassName({ variant, size }: ButtonStyleOptions): string {
  return joinClassNames(BASE_CLASS_NAME, VARIANT_CLASS_NAMES[variant], ICON_ONLY_SIZE_CLASS_NAMES[size])
}
