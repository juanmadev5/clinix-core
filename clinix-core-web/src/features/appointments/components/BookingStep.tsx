import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { joinClassNames } from '../../../shared/ui'

interface BookingStepProps {
  stepNumber: number
  isComplete: boolean
  children: ReactNode
}

const COMPLETE_MARKER_CLASS_NAME = 'border-primary bg-primary text-on-accent'
const PENDING_MARKER_CLASS_NAME = 'border-border bg-surface text-text-muted'

function getMarkerClassName(isComplete: boolean): string {
  if (isComplete) {
    return COMPLETE_MARKER_CLASS_NAME
  }
  return PENDING_MARKER_CLASS_NAME
}

/** One numbered step of the booking flow, joined to the next by a vertical rule. The marker is
 * decorative - the surrounding `<ol>` already conveys the order. */
export function BookingStep({ stepNumber, isComplete, children }: BookingStepProps) {
  return (
    <li className="group relative flex gap-4 pb-6 last:pb-0">
      <span
        aria-hidden="true"
        className="absolute top-7 bottom-1 left-3.5 w-px bg-border group-last:hidden"
      />
      <span
        aria-hidden="true"
        className={joinClassNames(
          'relative -mt-1 flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tabular-nums transition-colors',
          getMarkerClassName(isComplete),
        )}
      >
        {isComplete && <Check className="size-4" />}
        {!isComplete && stepNumber}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  )
}
