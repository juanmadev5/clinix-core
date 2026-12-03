import type { ReactNode } from 'react'
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { joinClassNames } from './classNames'

export type InlineAlertTone = 'danger' | 'warning' | 'success' | 'info'

interface ToneStyle {
  icon: LucideIcon
  role: 'alert' | 'status'
  containerClassName: string
  iconClassName: string
}

const TONE_STYLES: Record<InlineAlertTone, ToneStyle> = {
  danger: { icon: CircleAlert, role: 'alert', containerClassName: 'bg-danger-subtle', iconClassName: 'text-danger' },
  warning: { icon: TriangleAlert, role: 'alert', containerClassName: 'bg-warning-subtle', iconClassName: 'text-warning' },
  success: { icon: CircleCheck, role: 'status', containerClassName: 'bg-success-subtle', iconClassName: 'text-success' },
  info: { icon: Info, role: 'status', containerClassName: 'bg-primary-subtle', iconClassName: 'text-primary' },
}

interface InlineAlertProps {
  tone?: InlineAlertTone
  children: ReactNode
}

/** A message shown right where something happened (a failed save, a list that didn't load) -
 * errors/warnings are announced as alerts, success/info as a polite status. */
export function InlineAlert({ tone = 'danger', children }: InlineAlertProps) {
  const { icon: Icon, role, containerClassName, iconClassName } = TONE_STYLES[tone]

  return (
    <div role={role} className={joinClassNames('flex items-start gap-3 rounded-md px-3 py-2.5 text-sm text-text', containerClassName)}>
      <Icon aria-hidden="true" className={joinClassNames('mt-0.5 size-4 shrink-0', iconClassName)} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
