import { lazy } from 'react'

export const AppointmentsPage = lazy(() =>
  import('../features/appointments/components/AppointmentsPage').then((module) => ({ default: module.AppointmentsPage })),
)
export const AuditEventsPage = lazy(() =>
  import('../features/audit-events/components/AuditEventsPage').then((module) => ({ default: module.AuditEventsPage })),
)
export const ClinicalRecordPage = lazy(() =>
  import('../features/clinical-records/components/ClinicalRecordPage').then((module) => ({ default: module.ClinicalRecordPage })),
)
export const CorridorDetailPage = lazy(() =>
  import('../features/corridors/components/CorridorDetailPage').then((module) => ({ default: module.CorridorDetailPage })),
)
export const CorridorsPage = lazy(() =>
  import('../features/corridors/components/CorridorsPage').then((module) => ({ default: module.CorridorsPage })),
)
export const CorridorBoardPage = lazy(() =>
  import('../features/queue/components/CorridorBoardPage').then((module) => ({ default: module.CorridorBoardPage })),
)
export const MedicQueuePage = lazy(() =>
  import('../features/queue/components/MedicQueuePage').then((module) => ({ default: module.MedicQueuePage })),
)
export const MedicConfigurationPage = lazy(() =>
  import('../features/medic-configuration/components/MedicConfigurationPage').then((module) => ({ default: module.MedicConfigurationPage })),
)
export const PatientAccessPage = lazy(() =>
  import('../features/patient-access/components/PatientAccessPage').then((module) => ({ default: module.PatientAccessPage })),
)
export const PatientsPage = lazy(() =>
  import('../features/patients/components/PatientsPage').then((module) => ({ default: module.PatientsPage })),
)
export const SpecialtiesPage = lazy(() =>
  import('../features/specialties/components/SpecialtiesPage').then((module) => ({ default: module.SpecialtiesPage })),
)
export const UsersPage = lazy(() =>
  import('../features/users/components/UsersPage').then((module) => ({ default: module.UsersPage })),
)

export const AppLayout = lazy(() => import('./AppLayout').then((module) => ({ default: module.AppLayout })))
