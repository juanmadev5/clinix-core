import { toOpenApiInteger } from '../../../shared/api/openApiInteger'
import { mapPagedResponse } from '../../../shared/api/pagedResponse'
import type {
  AssignConsultingRoomNumberRequestDto,
  ConsultingRoomNumber,
  MedicConsultingRoomNumberResponseDto,
  MedicScheduleBlockRecord,
  MedicScheduleBlockResponseDto,
  MedicSpecialtyEnablementRecord,
  MedicSpecialtyResponseDto,
  PagedMedicScheduleResponseDto,
  PagedMedicSpecialtyResponseDto,
  ReplaceMedicScheduleRequestDto,
  ReplaceMedicSpecialtiesRequestDto,
  ScheduleBlock,
  SpecialtyEnablement,
} from '../types/medicConfiguration.types'

export function mapScheduleBlocksToReplaceRequest(blocks: ScheduleBlock[]): ReplaceMedicScheduleRequestDto {
  return {
    blocks: blocks.map((block) => ({
      day_of_week: block.dayOfWeek,
      start_time: block.startTime,
      end_time: block.endTime,
    })),
  }
}

export function mapScheduleBlockResponseToRecord(response: MedicScheduleBlockResponseDto): MedicScheduleBlockRecord {
  return {
    id: response.block_id,
    dayOfWeek: response.day_of_week,
    startTime: response.start_time,
    endTime: response.end_time,
  }
}

export function mapScheduleBlockListResponseToPage(response: PagedMedicScheduleResponseDto) {
  return mapPagedResponse(response, mapScheduleBlockResponseToRecord)
}

export function mapSpecialtyEnablementsToReplaceRequest(
  enablements: SpecialtyEnablement[],
): ReplaceMedicSpecialtiesRequestDto {
  return {
    specialties: enablements.map((enablement) => ({
      specialty_id: enablement.specialtyId,
      consultation_duration_minutes: enablement.consultationDurationMinutes,
    })),
  }
}

export function mapSpecialtyEnablementResponseToRecord(
  response: MedicSpecialtyResponseDto,
): MedicSpecialtyEnablementRecord {
  return {
    specialtyId: response.specialty_id,
    specialtyName: response.specialty_name,
    consultationDurationMinutes: toOpenApiInteger(response.consultation_duration_minutes),
  }
}

export function mapSpecialtyEnablementListResponseToPage(response: PagedMedicSpecialtyResponseDto) {
  return mapPagedResponse(response, mapSpecialtyEnablementResponseToRecord)
}

export function mapConsultingRoomNumberToRequest(
  consultingRoomNumber: ConsultingRoomNumber,
): AssignConsultingRoomNumberRequestDto {
  return { consulting_room_number: consultingRoomNumber }
}

export function mapConsultingRoomNumberResponse(response: MedicConsultingRoomNumberResponseDto): ConsultingRoomNumber {
  if (response.consulting_room_number === null) {
    return null
  }
  return toOpenApiInteger(response.consulting_room_number)
}
