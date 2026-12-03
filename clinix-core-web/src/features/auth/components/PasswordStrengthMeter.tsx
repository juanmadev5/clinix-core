import { useTranslation } from 'react-i18next'
import { joinClassNames } from '../../../shared/ui'
import { getPasswordStrength } from '../passwordStrength'
import type { PasswordStrength } from '../passwordStrength'

const STRENGTH_LEVELS: readonly PasswordStrength[] = ['weak', 'fair', 'strong']

const FILLED_SEGMENT_CLASS_NAMES: Record<PasswordStrength, string> = {
  weak: 'bg-danger',
  fair: 'bg-warning',
  strong: 'bg-success',
}

const LABEL_CLASS_NAMES: Record<PasswordStrength, string> = {
  weak: 'text-danger',
  fair: 'text-warning',
  strong: 'text-success',
}

interface PasswordStrengthMeterProps {
  password: string
}

/** A three-step strength bar under the new-password field - hidden until something is typed. The
 * label carries the meaning; the bar's color only reinforces it. */
export function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  const { t } = useTranslation()

  if (password.length === 0) {
    return null
  }

  const strength = getPasswordStrength(password)
  const filledSegmentCount = STRENGTH_LEVELS.indexOf(strength) + 1

  return (
    <div className="flex items-center gap-3">
      <div aria-hidden="true" className="flex flex-1 gap-1">
        {STRENGTH_LEVELS.map((level, levelIndex) => (
          <span
            key={level}
            className={joinClassNames(
              'h-1.5 flex-1 rounded-full transition-colors',
              levelIndex < filledSegmentCount ? FILLED_SEGMENT_CLASS_NAMES[strength] : 'bg-border',
            )}
          />
        ))}
      </div>
      <p aria-live="polite" className={joinClassNames('text-xs font-medium', LABEL_CLASS_NAMES[strength])}>
        {t('auth.changePassword.strength.label', { strength: t(`auth.changePassword.strength.${strength}`) })}
      </p>
    </div>
  )
}
