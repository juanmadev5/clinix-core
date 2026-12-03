import { HttpMedicConfigurationService } from './httpMedicConfigurationService'
import type { MedicConfigurationService } from './medicConfigurationService'

export const medicConfigurationService: MedicConfigurationService = new HttpMedicConfigurationService()

export type { MedicConfigurationService } from './medicConfigurationService'
