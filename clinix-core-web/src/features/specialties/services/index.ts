import { HttpSpecialtiesService } from './httpSpecialtiesService'
import type { SpecialtiesService } from './specialtiesService'

export const specialtiesService: SpecialtiesService = new HttpSpecialtiesService()

export type { SpecialtiesService } from './specialtiesService'
