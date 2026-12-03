import { HttpPatientsService } from './httpPatientsService'
import type { PatientsService } from './patientsService'

export const patientsService: PatientsService = new HttpPatientsService()

export type { PatientsService } from './patientsService'
