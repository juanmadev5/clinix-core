import { joinClassNames } from './classNames'

export type StatusTone = 'success' | 'danger' | 'warning' | 'primary' | 'neutral'

const DOT_CLASS_NAMES: Record<StatusTone, string> = {
  success: 'bg-success',
  danger: 'bg-danger',
  warning: 'bg-warning',
  primary: 'bg-primary',
  neutral: 'bg-text-muted',
}

const LABEL_CLASS_NAMES: Record<StatusTone, string> = {
  success: 'text-success',
  danger: 'text-danger',
  warning: 'text-warning',
  primary: 'text-primary',
  neutral: 'text-text-muted',
}

interface StatusDotProps {
  tone: StatusTone
  label: string
}

/** A status as a small colored dot plus its label in the same color - never a pill/badge. The
 * label always carries the meaning on its own; the color only reinforces it. */
export function StatusDot({ tone, label }: StatusDotProps) {
  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <span aria-hidden="true" className={joinClassNames('size-2 shrink-0 rounded-full', DOT_CLASS_NAMES[tone])} />
      <span className={LABEL_CLASS_NAMES[tone]}>{label}</span>
    </span>
  )
}
