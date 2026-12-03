import { generatePath } from 'react-router-dom'

/** Route paths - always English regardless of UI language: like every code identifier, a URL
 * path is part of the codebase, not user-facing copy, so it is never translated - only the text
 * rendered on screen goes through i18n. */
export const ROUTE_PATHS = {
  login: '/login',
  changePassword: '/change-password',
  home: '/',
  users: '/users',
  specialties: '/specialties',
  medicConfiguration: '/medic-configuration',
  patients: '/patients',
  appointments: '/appointments',
  /** The patient list links here with the patient in router state, so the header renders without
   * a round trip; a directly-typed/reloaded URL loads the patient by id instead - see
   * `ClinicalRecordPage`'s own doc comment. */
  patientClinicalRecord: '/patients/:patientId',
  patientAccess: '/patient-access',
  auditEvents: '/audit-events',
  medicQueue: '/my-queue',
  corridors: '/corridors',
  corridorDetail: '/corridors/:corridorId',
  /** The waiting-room screen - rendered outside the app shell, full viewport, for a TV. */
  corridorBoard: '/corridors/:corridorId/board',
} as const

/** Builds a concrete `patientClinicalRecord` path for a given patient id - derived from the route
 * pattern itself via React Router's `generatePath`, so the two can never drift apart. */
export function buildPatientClinicalRecordPath(patientId: string): string {
  return generatePath(ROUTE_PATHS.patientClinicalRecord, { patientId })
}

export function buildCorridorDetailPath(corridorId: string): string {
  return generatePath(ROUTE_PATHS.corridorDetail, { corridorId })
}

export function buildCorridorBoardPath(corridorId: string): string {
  return generatePath(ROUTE_PATHS.corridorBoard, { corridorId })
}
