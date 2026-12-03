import { mapPagedResponse } from '../../../shared/api/pagedResponse'
import { toOpenApiInteger } from '../../../shared/api/openApiInteger'
import type {
  ConsultingRoom,
  ConsultingRoomListPage,
  ConsultingRoomResponseDto,
  Corridor,
  CorridorEligibleMedic,
  CorridorEligibleMedicListPage,
  CorridorEligibleMedicResponseDto,
  CorridorListPage,
  CorridorResponseDto,
  CreateCorridorInput,
  CreateCorridorRequestDto,
  MedicCorridorAssignment,
  MedicCorridorAssignmentListPage,
  MedicCorridorAssignmentResponseDto,
  PagedConsultingRoomResponseDto,
  PagedCorridorEligibleMedicResponseDto,
  PagedCorridorResponseDto,
  PagedMedicCorridorAssignmentResponseDto,
} from '../types/corridors.types'

export function mapCreateCorridorInputToRequest(input: CreateCorridorInput): CreateCorridorRequestDto {
  return { name: input.name.trim() }
}

export function mapCorridorResponseToCorridor(response: CorridorResponseDto): Corridor {
  return { id: response.corridor_id, name: response.name }
}

export function mapCorridorListResponseToPage(response: PagedCorridorResponseDto): CorridorListPage {
  return mapPagedResponse(response, mapCorridorResponseToCorridor)
}

export function mapConsultingRoomResponseToConsultingRoom(response: ConsultingRoomResponseDto): ConsultingRoom {
  return {
    id: response.consulting_room_id,
    corridorId: response.corridor_id,
    number: toOpenApiInteger(response.number),
  }
}

export function mapConsultingRoomListResponseToPage(response: PagedConsultingRoomResponseDto): ConsultingRoomListPage {
  return mapPagedResponse(response, mapConsultingRoomResponseToConsultingRoom)
}

export function mapMedicCorridorAssignmentResponseToAssignment(
  response: MedicCorridorAssignmentResponseDto,
): MedicCorridorAssignment {
  return {
    id: response.assignment_id,
    corridorId: response.corridor_id,
    medicId: response.medic_id,
    medicFirstName: response.medic_first_name,
    medicLastName: response.medic_last_name,
    assignedAt: response.assigned_at,
  }
}

export function mapMedicCorridorAssignmentListResponseToPage(
  response: PagedMedicCorridorAssignmentResponseDto,
): MedicCorridorAssignmentListPage {
  return mapPagedResponse(response, mapMedicCorridorAssignmentResponseToAssignment)
}

export function mapCorridorEligibleMedicResponseToMedic(response: CorridorEligibleMedicResponseDto): CorridorEligibleMedic {
  return {
    medicId: response.medic_id,
    firstName: response.first_name,
    lastName: response.last_name,
    consultingRoomNumber: toOpenApiInteger(response.consulting_room_number),
    corridorId: response.corridor_id,
  }
}

export function mapCorridorEligibleMedicListResponseToPage(
  response: PagedCorridorEligibleMedicResponseDto,
): CorridorEligibleMedicListPage {
  return mapPagedResponse(response, mapCorridorEligibleMedicResponseToMedic)
}
