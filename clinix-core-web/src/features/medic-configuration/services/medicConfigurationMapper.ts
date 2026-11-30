import { mapPagedResponse } from '../../../shared/api/pagedResponse'
import type {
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

/** `MedicSpecialtyResponse.consultation_duration_minutes` is typed `number | string` by the
 * OpenAPI schema generator (every int32 field is), even though the real runtime response always
 * serializes a plain JSON number - normalize defensively either way, same reasoning as
 * `shared/api/pagedResponse.ts`'s own pagination-field handling. */
function toDurationInteger(value: number | string): number {
  if (typeof value === 'string') {
    return Number.parseInt(value, 10)
  }
  return value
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
    consultationDurationMinutes: toDurationInteger(response.consultation_duration_minutes),
  }
}

export function mapSpecialtyEnablementListResponseToPage(response: PagedMedicSpecialtyResponseDto) {
  return mapPagedResponse(response, mapSpecialtyEnablementResponseToRecord)
}
