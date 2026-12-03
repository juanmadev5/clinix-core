/**
 * The action families clinix-core-server records, by the prefix every action of that family starts
 * with (`auth.login_failed` belongs to `auth`). `GET /api/v1/audit-events`'s `action` filter
 * matches by prefix, so filtering by `${category}.` returns the whole family. The trailing dot
 * matters: `patient.` must not also match `patient_access.granted`.
 */
export const AUDIT_ACTION_CATEGORIES = [
  'auth',
  'user',
  'patient',
  'patient_access',
  'appointment',
  'queue',
  'consultation_note',
  'prescription',
  'patient_medical_background',
  'patient_attachment',
  'specialty',
  'medic_schedule',
  'medic_specialty',
  'medic',
  'corridor',
  'consulting_room',
  'medic_corridor_assignment',
] as const

export type AuditActionCategory = (typeof AUDIT_ACTION_CATEGORIES)[number]

const ACTION_PREFIX_SEPARATOR = '.'

export function toActionPrefix(category: AuditActionCategory): string {
  return `${category}${ACTION_PREFIX_SEPARATOR}`
}
