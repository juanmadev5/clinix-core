import { generatePath } from 'react-router-dom'

/** Route paths - always English regardless of UI language: like every code identifier, a URL
 * path is part of the codebase, not user-facing copy, so it is never translated - only the text
 * rendered on screen goes through i18n. */
export const ROUTE_PATHS = {
  login: '/login',
  home: '/',
  users: '/users',
  specialties: '/specialties',
  medicConfiguration: '/medic-configuration',
  patients: '/patients',
  appointments: '/appointments',
  /** `PatientsController` exposes no get-patient-by-id endpoint, so there's nothing this screen
   * could call to load the patient from the id alone - it reads the patient's own data from router
   * state instead, see `ClinicalRecordPage`'s own doc comment. */
  patientClinicalRecord: '/patients/:patientId',
} as const

/** Builds a concrete `patientClinicalRecord` path for a given patient id - derived from the route
 * pattern itself via React Router's `generatePath`, so the two can never drift apart. */
export function buildPatientClinicalRecordPath(patientId: string): string {
  return generatePath(ROUTE_PATHS.patientClinicalRecord, { patientId })
}
