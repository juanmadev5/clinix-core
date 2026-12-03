import { MINIMUM_PASSWORD_LENGTH } from './authValidationRules'

export type PasswordStrength = 'weak' | 'fair' | 'strong'

/** From this length on, length alone counts as one more point of strength. */
const LONG_PASSWORD_LENGTH = 12
const FAIR_SCORE = 3
const STRONG_SCORE = 4

const CHARACTER_CLASS_PATTERNS: readonly RegExp[] = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^a-zA-Z0-9]/]

/**
 * A coarse, client-side-only hint of how guessable a new password is - one point per character
 * class used (lowercase, uppercase, digit, symbol) plus one for being long. Purely advisory: the
 * server only enforces the length bounds, so this never blocks submitting.
 */
export function getPasswordStrength(password: string): PasswordStrength {
  if (password.length < MINIMUM_PASSWORD_LENGTH) {
    return 'weak'
  }
  const characterClassCount = CHARACTER_CLASS_PATTERNS.filter((pattern) => pattern.test(password)).length
  let score = characterClassCount
  if (password.length >= LONG_PASSWORD_LENGTH) {
    score += 1
  }
  if (score >= STRONG_SCORE) {
    return 'strong'
  }
  if (score >= FAIR_SCORE) {
    return 'fair'
  }
  return 'weak'
}
