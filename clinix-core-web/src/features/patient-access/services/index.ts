import { HttpPatientAccessService } from './httpPatientAccessService'
import type { PatientAccessService } from './patientAccessService'

export const patientAccessService: PatientAccessService = new HttpPatientAccessService()

export type { PatientAccessService } from './patientAccessService'
