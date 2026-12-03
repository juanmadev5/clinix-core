import { LoaderCircle } from 'lucide-react'
import { joinClassNames } from './classNames'

interface SpinnerProps {
  /** When given, the spinner announces itself as a loading status with this text; without it,
   * it's purely decorative (e.g. inside a button that already carries `aria-busy`). */
  label?: string
  className?: string
}

export function Spinner({ label, className }: SpinnerProps) {
  const icon = <LoaderCircle aria-hidden="true" className={joinClassNames('size-4 animate-spin', className)} />

  if (!label) {
    return icon
  }

  return (
    <span role="status" className="inline-flex items-center gap-2 text-sm text-text-muted">
      {icon}
      <span>{label}</span>
    </span>
  )
}
