/** Keyboard-only focus ring for buttons/links/tabs - a mouse click doesn't leave a ring behind, a
 * Tab keypress always does. */
export const FOCUS_RING_CLASS_NAME =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

/** Text-entry controls keep their ring on any focus (mouse included), since the caret alone is too
 * faint a cue for which field is active. `text-base` below `sm` stops iOS Safari from zooming the
 * page on focus, which it does for any input under 16px. Height is left to each control, since a
 * single-line input and a textarea need different ones. */
export const FORM_CONTROL_CLASS_NAME =
  'rounded-md border border-border bg-surface px-3 text-base text-text placeholder:text-text-muted focus:outline-2 focus:outline-offset-0 focus:outline-primary disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-danger sm:text-sm'
