import type { UseFormRegisterReturn } from 'react-hook-form'
import { Spinner } from '../../../shared/ui'
import { toHourMinute } from '../../../shared/utils/dates'
import type { AvailableSlot } from '../types/appointments.types'

interface SlotPickerProps {
  legend: string
  slots: AvailableSlot[]
  isLoading: boolean
  /** True until whatever the slots depend on (médico, date) has been chosen. */
  isDisabled: boolean
  /** Explains what to choose first, shown while `isDisabled`. */
  disabledHint: string
  noSlotsMessage: string
  loadingLabel: string
  error?: string
  registration: UseFormRegisterReturn
}

/**
 * The available start times as a grid of time buttons - a native radio group under the hood (one
 * Tab stop, arrow keys move between times, the legend names the group), visually a grid of
 * toggle-like tiles. Shared by booking and rescheduling, which pick a slot the exact same way.
 */
export function SlotPicker({
  legend,
  slots,
  isLoading,
  isDisabled,
  disabledHint,
  noSlotsMessage,
  loadingLabel,
  error,
  registration,
}: SlotPickerProps) {
  const isReady = !isDisabled && !isLoading

  return (
    <fieldset disabled={isDisabled} className="flex min-w-0 flex-col gap-2">
      <legend className="mb-1.5 text-sm font-medium text-text">{legend}</legend>
      {isDisabled && <p className="text-sm text-text-muted">{disabledHint}</p>}
      {!isDisabled && isLoading && <Spinner label={loadingLabel} />}
      {isReady && slots.length === 0 && <p className="text-sm text-text-muted">{noSlotsMessage}</p>}
      {isReady && slots.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {slots.map((slot) => (
            <label key={slot} className="relative">
              <input type="radio" value={slot} className="peer sr-only" {...registration} />
              <span className="flex h-10 cursor-pointer items-center justify-center rounded-md border border-border bg-surface text-sm font-medium text-text tabular-nums transition-colors peer-checked:border-primary peer-checked:bg-primary peer-checked:text-on-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary hover:bg-surface-muted peer-checked:hover:bg-primary/90">
                {toHourMinute(slot)}
              </span>
            </label>
          ))}
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </fieldset>
  )
}
