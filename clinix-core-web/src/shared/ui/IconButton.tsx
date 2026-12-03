import type { ComponentPropsWithRef } from 'react'
import type { LucideIcon } from 'lucide-react'
import { getIconButtonClassName } from './buttonStyles'
import type { ButtonSize, ButtonVariant } from './buttonStyles'
import { joinClassNames } from './classNames'

interface IconButtonProps extends Omit<ComponentPropsWithRef<'button'>, 'children' | 'aria-label'> {
  icon: LucideIcon
  /** Required: an icon-only control has no visible text, so this is its only accessible name. Also
   * shown as the native tooltip for pointer users. */
  label: string
  variant?: ButtonVariant
  size?: ButtonSize
}

export function IconButton({
  icon: Icon,
  label,
  variant = 'ghost',
  size = 'md',
  type = 'button',
  className,
  ...buttonProps
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={joinClassNames(getIconButtonClassName({ variant, size }), className)}
      {...buttonProps}
    >
      <Icon aria-hidden="true" className="size-4" />
    </button>
  )
}
