import type { CorridorsService } from './corridorsService'
import { HttpCorridorsService } from './httpCorridorsService'

export const corridorsService: CorridorsService = new HttpCorridorsService()

export type { CorridorsService } from './corridorsService'
