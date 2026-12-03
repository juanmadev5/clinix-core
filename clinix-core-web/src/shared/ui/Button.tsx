import type { ComponentPropsWithRef } from 'react'
import type { LucideIcon } from 'lucide-react'
import { getButtonClassName } from './buttonStyles'
import type { ButtonSize, ButtonVariant } from './buttonStyles'
import { joinClassNames } from './classNames'
import { Spinner } from './Spinner'

interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: ButtonVariant
  size?: ButtonSize
  /** Leading icon - decorative, the button's text stays its accessible name. */
  icon?: LucideIcon
  trailingIcon?: LucideIcon
  /** Disables the button, swaps the leading icon for a spinner and sets `aria-busy`. */
  isLoading?: boolean
  /** Replaces the button's text while `isLoading` (e.g. "Saving..."). */
  loadingLabel?: string
}

export function Button({
  variant = 'secondary',
  size = 'md',
  icon: LeadingIcon,
  trailingIcon: TrailingIcon,
  isLoading = false,
  loadingLabel,
  type = 'button',
  disabled,
  className,
  children,
  ...buttonProps
}: ButtonProps) {
  let content = children
  if (isLoading && loadingLabel) {
    content = loadingLabel
  }

  let leadingVisual = null
  if (isLoading) {
    leadingVisual = <Spinner />
  } else if (LeadingIcon) {
    leadingVisual = <LeadingIcon aria-hidden="true" className="size-4" />
  }

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={joinClassNames(getButtonClassName({ variant, size }), className)}
      {...buttonProps}
    >
      {leadingVisual}
      {content}
      {TrailingIcon && <TrailingIcon aria-hidden="true" className="size-4" />}
    </button>
  )
}
