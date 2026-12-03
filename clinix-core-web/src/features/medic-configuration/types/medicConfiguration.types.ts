import type { components } from '../../../shared/api/generated-types'
import type { PagedResult } from '../../../shared/api/pagedResponse'

/**
 * Wire-format DTOs for `MedicSchedulesController`/`MedicSpecialtiesController`/the médico
 * consulting-room-number endpoints - sourced from
 * the generated OpenAPI schema (`shared/api/generated-types.ts`), never hand-written, so they
 * can never drift from clinix-core-server's real contract.
 */
export type DayOfWeekDto = components['schemas']['DayOfWeek']
export type ScheduleBlockRequestDto = components['schemas']['ScheduleBlockRequest']
export type ReplaceMedicScheduleRequestDto = components['schemas']['ReplaceMedicScheduleRequest']
export type MedicScheduleBlockResponseDto = components['schemas']['MedicScheduleBlockResponse']
export type PagedMedicScheduleResponseDto = components['schemas']['PagedResponseOfMedicScheduleBlockResponse']
export type MedicSpecialtyEnablementRequestDto = components['schemas']['MedicSpecialtyEnablementRequest']
export type ReplaceMedicSpecialtiesRequestDto = components['schemas']['ReplaceMedicSpecialtiesRequest']
export type MedicSpecialtyResponseDto = components['schemas']['MedicSpecialtyResponse']
export type PagedMedicSpecialtyResponseDto = components['schemas']['PagedResponseOfMedicSpecialtyResponse']
export type MedicConsultingRoomNumberResponseDto = components['schemas']['MedicConsultingRoomNumberResponse']
export type AssignConsultingRoomNumberRequestDto = components['schemas']['AssignConsultingRoomNumberRequest']

/** The `DayOfWeek` wire enum's values double as the view model's own representation - unlike
 * `Role`, the backend serializes this the same lowercase string both in the JWT-adjacent app code
 * and on the wire, so no PascalCase/snake_case translation table is needed. */
export type DayOfWeek = NonNullable<DayOfWeekDto>

export const DAYS_OF_WEEK: readonly DayOfWeek[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
]

/** One block of a médico's weekly schedule - the editable view model. `startTime`/`endTime` are
 * `HH:mm:ss` strings, matching the wire format exactly (a plain `<input type="time">` value is
 * `HH:mm`, normalized to `HH:mm:ss` at the form boundary). */
export interface ScheduleBlock {
  dayOfWeek: DayOfWeek
  startTime: string
  endTime: string
}

/** A stored schedule block, as returned by the backend - adds the server-assigned id on top of
 * the plain `ScheduleBlock` shape used for writes. */
export interface MedicScheduleBlockRecord extends ScheduleBlock {
  id: string
}

export type MedicScheduleBlockListPage = PagedResult<MedicScheduleBlockRecord>

/** One specialty a médico has enabled, for writing (`PUT`) - the duration the médico spends per
 * consultation of this specialty. */
export interface SpecialtyEnablement {
  specialtyId: string
  consultationDurationMinutes: number
}

/** A stored specialty enablement, as returned by the backend - adds the specialty's own name so
 * a caller never needs a second lookup just to display it. */
export interface MedicSpecialtyEnablementRecord extends SpecialtyEnablement {
  specialtyName: string
}

export type MedicSpecialtyEnablementListPage = PagedResult<MedicSpecialtyEnablementRecord>

/** The number of the consulting room a médico attends in - what the waiting-room screens show
 * next to their name. `null` while none is assigned. */
export type ConsultingRoomNumber = number | null
