import { HttpClinicalRecordsService } from './httpClinicalRecordsService'
import type { ClinicalRecordsService } from './clinicalRecordsService'

export const clinicalRecordsService: ClinicalRecordsService = new HttpClinicalRecordsService()

export type { ClinicalRecordsService } from './clinicalRecordsService'
