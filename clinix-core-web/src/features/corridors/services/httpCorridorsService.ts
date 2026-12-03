import { apiRequest } from '../../../shared/api/httpClient'
import type {
  ConsultingRoom,
  ConsultingRoomListPage,
  ConsultingRoomResponseDto,
  Corridor,
  CorridorEligibleMedicListPage,
  CorridorListPage,
  CorridorResponseDto,
  CreateConsultingRoomRequestDto,
  CreateCorridorInput,
  CreateMedicCorridorAssignmentRequestDto,
  MedicCorridorAssignment,
  MedicCorridorAssignmentListPage,
  MedicCorridorAssignmentResponseDto,
  PagedConsultingRoomResponseDto,
  PagedCorridorEligibleMedicResponseDto,
  PagedCorridorResponseDto,
  PagedMedicCorridorAssignmentResponseDto,
} from '../types/corridors.types'
import {
  mapConsultingRoomListResponseToPage,
  mapConsultingRoomResponseToConsultingRoom,
  mapCorridorEligibleMedicListResponseToPage,
  mapCorridorListResponseToPage,
  mapCorridorResponseToCorridor,
  mapCreateCorridorInputToRequest,
  mapMedicCorridorAssignmentListResponseToPage,
  mapMedicCorridorAssignmentResponseToAssignment,
} from './corridorsMapper'
import type { CorridorsService } from './corridorsService'

const CORRIDORS_PATH = '/api/v1/corridors'
const CORRIDOR_ELIGIBLE_MEDICS_PATH = '/api/v1/medics/corridor-eligible'

function buildPageQuery(page: number, pageSize: number): string {
  return new URLSearchParams({ page: String(page), page_size: String(pageSize) }).toString()
}

function buildCorridorPath(corridorId: string, subResource: 'consulting-rooms' | 'medic-assignments'): string {
  return `${CORRIDORS_PATH}/${encodeURIComponent(corridorId)}/${subResource}`
}

/**
 * Real implementation of {@link CorridorsService} - calls clinix-core-server's documented
 * endpoints through the shared API client, which already normalizes any non-2xx response into an
 * `AppError`.
 */
export class HttpCorridorsService implements CorridorsService {
  async listCorridors(page: number, pageSize: number, accessToken: string): Promise<CorridorListPage> {
    const response = await apiRequest<PagedCorridorResponseDto>({
      method: 'GET',
      path: `${CORRIDORS_PATH}?${buildPageQuery(page, pageSize)}`,
      accessToken,
    })
    return mapCorridorListResponseToPage(response)
  }

  async createCorridor(input: CreateCorridorInput, accessToken: string): Promise<Corridor> {
    const response = await apiRequest<CorridorResponseDto>({
      method: 'POST',
      path: CORRIDORS_PATH,
      body: mapCreateCorridorInputToRequest(input),
      accessToken,
    })
    return mapCorridorResponseToCorridor(response)
  }

  async listConsultingRooms(
    corridorId: string,
    page: number,
    pageSize: number,
    accessToken: string,
  ): Promise<ConsultingRoomListPage> {
    const response = await apiRequest<PagedConsultingRoomResponseDto>({
      method: 'GET',
      path: `${buildCorridorPath(corridorId, 'consulting-rooms')}?${buildPageQuery(page, pageSize)}`,
      accessToken,
    })
    return mapConsultingRoomListResponseToPage(response)
  }

  async createConsultingRoom(corridorId: string, number: number, accessToken: string): Promise<ConsultingRoom> {
    const body: CreateConsultingRoomRequestDto = { number }
    const response = await apiRequest<ConsultingRoomResponseDto>({
      method: 'POST',
      path: buildCorridorPath(corridorId, 'consulting-rooms'),
      body,
      accessToken,
    })
    return mapConsultingRoomResponseToConsultingRoom(response)
  }

  async listMedicAssignments(
    corridorId: string,
    page: number,
    pageSize: number,
    accessToken: string,
  ): Promise<MedicCorridorAssignmentListPage> {
    const response = await apiRequest<PagedMedicCorridorAssignmentResponseDto>({
      method: 'GET',
      path: `${buildCorridorPath(corridorId, 'medic-assignments')}?${buildPageQuery(page, pageSize)}`,
      accessToken,
    })
    return mapMedicCorridorAssignmentListResponseToPage(response)
  }

  async assignMedic(corridorId: string, medicId: string, accessToken: string): Promise<MedicCorridorAssignment> {
    const body: CreateMedicCorridorAssignmentRequestDto = { medic_id: medicId }
    const response = await apiRequest<MedicCorridorAssignmentResponseDto>({
      method: 'POST',
      path: buildCorridorPath(corridorId, 'medic-assignments'),
      body,
      accessToken,
    })
    return mapMedicCorridorAssignmentResponseToAssignment(response)
  }

  async listCorridorEligibleMedics(
    page: number,
    pageSize: number,
    accessToken: string,
  ): Promise<CorridorEligibleMedicListPage> {
    const response = await apiRequest<PagedCorridorEligibleMedicResponseDto>({
      method: 'GET',
      path: `${CORRIDOR_ELIGIBLE_MEDICS_PATH}?${buildPageQuery(page, pageSize)}`,
      accessToken,
    })
    return mapCorridorEligibleMedicListResponseToPage(response)
  }
}
