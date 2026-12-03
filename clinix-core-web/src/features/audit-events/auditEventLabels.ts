import type { useTranslation } from 'react-i18next'

type TranslateFunction = ReturnType<typeof useTranslation>['t']
type I18nInstance = ReturnType<typeof useTranslation>['i18n']

const ACTION_LABEL_KEY_PREFIX = 'auditEvents.actions'
const TARGET_TYPE_LABEL_KEY_PREFIX = 'auditEvents.targetTypes'

/** The localized label for an audit action code (e.g. `user.created` -> "Account created"), or
 * `null` for a code this build doesn't know yet - the caller then shows the raw code. Action codes
 * are dotted exactly like nested i18n keys, so the label lives at the same path. */
export function getAuditActionLabel(t: TranslateFunction, i18n: I18nInstance, action: string): string | null {
  const labelKey = `${ACTION_LABEL_KEY_PREFIX}.${action}`
  if (!i18n.exists(labelKey)) {
    return null
  }
  return t(labelKey)
}

/** The localized label for an audit target type (e.g. `patient` -> "Patient"), or the raw type for
 * one this build doesn't know yet. */
export function getAuditTargetTypeLabel(t: TranslateFunction, i18n: I18nInstance, targetType: string): string {
  const labelKey = `${TARGET_TYPE_LABEL_KEY_PREFIX}.${targetType}`
  if (!i18n.exists(labelKey)) {
    return targetType
  }
  return t(labelKey)
}
