import { apiRequest } from '../../../shared/api/httpClient'
import type {
  MedicConsultingRoomNumberResponseDto,
  MedicScheduleBlockResponseDto,
  MedicSpecialtyResponseDto,
  PagedMedicScheduleResponseDto,
  PagedMedicSpecialtyResponseDto,
} from '../types/medicConfiguration.types'
import type {
  ConsultingRoomNumber,
  MedicScheduleBlockRecord,
  MedicSpecialtyEnablementRecord,
  ScheduleBlock,
  SpecialtyEnablement,
} from '../types/medicConfiguration.types'
import {
  mapConsultingRoomNumberResponse,
  mapConsultingRoomNumberToRequest,
  mapScheduleBlockResponseToRecord,
  mapScheduleBlockListResponseToPage,
  mapScheduleBlocksToReplaceRequest,
  mapSpecialtyEnablementResponseToRecord,
  mapSpecialtyEnablementListResponseToPage,
  mapSpecialtyEnablementsToReplaceRequest,
} from './medicConfigurationMapper'
import type { MedicConfigurationService } from './medicConfigurationService'

/** Both resources are a "this médico's current full set" rather than a resource meant for
 * paginated browsing - a médico realistically never has anywhere near this many schedule blocks
 * or enabled specialties, so fetching one page at the backend's own documented maximum page size
 * is enough to get the complete set in a single call, without building paginated browsing UI for
 * an editor that always needs the whole collection to pre-populate a full-replace form anyway. */
const MAX_PAGE_SIZE = 100
const FIRST_PAGE = 1

function buildSchedulePath(medicId: string): string {
  return `/api/v1/medics/${medicId}/schedule`
}

function buildSpecialtiesPath(medicId: string): string {
  return `/api/v1/medics/${medicId}/specialties`
}

function buildConsultingRoomNumberPath(medicId: string): string {
  return `/api/v1/medics/${medicId}/consulting-room-number`
}

/**
 * Real implementation of {@link MedicConfigurationService} - calls clinix-core-server's
 * documented `MedicSchedulesController`/`MedicSpecialtiesController`/consulting-room-number
 * endpoints through the
 * shared API client, which already normalizes any non-2xx response into an `AppError`.
 */
export class HttpMedicConfigurationService implements MedicConfigurationService {
  async getSchedule(medicId: string, accessToken: string): Promise<MedicScheduleBlockRecord[]> {
    const queryString = new URLSearchParams({ page: String(FIRST_PAGE), page_size: String(MAX_PAGE_SIZE) }).toString()
    const response = await apiRequest<PagedMedicScheduleResponseDto>({
      method: 'GET',
      path: `${buildSchedulePath(medicId)}?${queryString}`,
      accessToken,
    })
    return mapScheduleBlockListResponseToPage(response).items
  }

  async replaceSchedule(
    medicId: string,
    blocks: ScheduleBlock[],
    accessToken: string,
  ): Promise<MedicScheduleBlockRecord[]> {
    const response = await apiRequest<MedicScheduleBlockResponseDto[]>({
      method: 'PUT',
      path: buildSchedulePath(medicId),
      body: mapScheduleBlocksToReplaceRequest(blocks),
      accessToken,
    })
    return response.map(mapScheduleBlockResponseToRecord)
  }

  async getSpecialtyEnablements(medicId: string, accessToken: string): Promise<MedicSpecialtyEnablementRecord[]> {
    const queryString = new URLSearchParams({ page: String(FIRST_PAGE), page_size: String(MAX_PAGE_SIZE) }).toString()
    const response = await apiRequest<PagedMedicSpecialtyResponseDto>({
      method: 'GET',
      path: `${buildSpecialtiesPath(medicId)}?${queryString}`,
      accessToken,
    })
    return mapSpecialtyEnablementListResponseToPage(response).items
  }

  async replaceSpecialtyEnablements(
    medicId: string,
    enablements: SpecialtyEnablement[],
    accessToken: string,
  ): Promise<MedicSpecialtyEnablementRecord[]> {
    const response = await apiRequest<MedicSpecialtyResponseDto[]>({
      method: 'PUT',
      path: buildSpecialtiesPath(medicId),
      body: mapSpecialtyEnablementsToReplaceRequest(enablements),
      accessToken,
    })
    return response.map(mapSpecialtyEnablementResponseToRecord)
  }

  async getConsultingRoomNumber(medicId: string, accessToken: string): Promise<ConsultingRoomNumber> {
    const response = await apiRequest<MedicConsultingRoomNumberResponseDto>({
      method: 'GET',
      path: buildConsultingRoomNumberPath(medicId),
      accessToken,
    })
    return mapConsultingRoomNumberResponse(response)
  }

  async assignConsultingRoomNumber(
    medicId: string,
    consultingRoomNumber: ConsultingRoomNumber,
    accessToken: string,
  ): Promise<ConsultingRoomNumber> {
    const response = await apiRequest<MedicConsultingRoomNumberResponseDto>({
      method: 'PUT',
      path: buildConsultingRoomNumberPath(medicId),
      body: mapConsultingRoomNumberToRequest(consultingRoomNumber),
      accessToken,
    })
    return mapConsultingRoomNumberResponse(response)
  }
}
