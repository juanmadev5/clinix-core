/** Route paths - always English regardless of UI language, per engineering-principles.md's
 * `## Language` section. */
export const ROUTE_PATHS = {
  login: '/login',
  home: '/',
  users: '/users',
  specialties: '/specialties',
  medicConfiguration: '/medic-configuration',
  patients: '/patients',
  appointments: '/appointments',
} as const
