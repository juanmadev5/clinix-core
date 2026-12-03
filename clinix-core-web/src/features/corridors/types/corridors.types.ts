import type { components } from '../../../shared/api/generated-types'
import type { PagedResult } from '../../../shared/api/pagedResponse'

/**
 * Wire-format DTOs for `CorridorsController`, `MedicCorridorAssignmentsController` and
 * `GET /api/v1/medics/corridor-eligible` - sourced from the generated OpenAPI schema
 * (`shared/api/generated-types.ts`), never hand-written, so they can never drift from
 * clinix-core-server's real contract.
 */
export type CreateCorridorRequestDto = components['schemas']['CreateCorridorRequest']
export type CorridorResponseDto = components['schemas']['CorridorResponse']
export type PagedCorridorResponseDto = components['schemas']['PagedResponseOfCorridorResponse']
export type CreateConsultingRoomRequestDto = components['schemas']['CreateConsultingRoomRequest']
export type ConsultingRoomResponseDto = components['schemas']['ConsultingRoomResponse']
export type PagedConsultingRoomResponseDto = components['schemas']['PagedResponseOfConsultingRoomResponse']
export type CreateMedicCorridorAssignmentRequestDto = components['schemas']['CreateMedicCorridorAssignmentRequest']
export type MedicCorridorAssignmentResponseDto = components['schemas']['MedicCorridorAssignmentResponse']
export type PagedMedicCorridorAssignmentResponseDto =
  components['schemas']['PagedResponseOfMedicCorridorAssignmentResponse']
export type CorridorEligibleMedicResponseDto = components['schemas']['CorridorEligibleMedicResponse']
export type PagedCorridorEligibleMedicResponseDto = components['schemas']['PagedResponseOfCorridorEligibleMedicResponse']

/** A waiting-room corridor ("pasillo"). */
export interface Corridor {
  id: string
  name: string
}

/** A consulting room ("consultorio") registered within a corridor - its `number` is unique across
 * the whole institution, not just within its corridor. */
export interface ConsultingRoom {
  id: string
  corridorId: string
  number: number
}

/** A médico currently assigned to a corridor. */
export interface MedicCorridorAssignment {
  id: string
  corridorId: string
  medicId: string
  medicFirstName: string
  medicLastName: string
  /** ISO 8601 timestamp. */
  assignedAt: string
}

/** A médico `display` may assign to a corridor - only médicos with a consulting room number are
 * ever eligible. `corridorId` is the corridor they're currently assigned to, if any. */
export interface CorridorEligibleMedic {
  medicId: string
  firstName: string
  lastName: string
  consultingRoomNumber: number
  corridorId: string | null
}

export interface CreateCorridorInput {
  name: string
}

export type CorridorListPage = PagedResult<Corridor>
export type ConsultingRoomListPage = PagedResult<ConsultingRoom>
export type MedicCorridorAssignmentListPage = PagedResult<MedicCorridorAssignment>
export type CorridorEligibleMedicListPage = PagedResult<CorridorEligibleMedic>
