import type {
  ConsultingRoomNumber,
  MedicScheduleBlockRecord,
  MedicSpecialtyEnablementRecord,
  ScheduleBlock,
  SpecialtyEnablement,
} from '../types/medicConfiguration.types'

/**
 * One method per `clinix-core-server` `MedicSchedulesController`/`MedicSpecialtiesController`/
 * consulting-room-number endpoint this feature needs. `HttpMedicConfigurationService` is the real `fetch`-based
 * implementation; any future alternative implementation satisfies this exact same interface, so
 * swapping one for the other is a one-line change in `services/index.ts` - no hook or component
 * changes.
 *
 * Both resources are full-replace (`PUT` replaces the entire collection, never incremental), per
 * `clinix-core-server`'s own documented contract - `replaceSchedule`/`replaceSpecialtyEnablements`
 * always send the médico's complete new set, never a single added/removed entry.
 *
 * Every method takes the acting user's `accessToken` explicitly, same convention as
 * `UsersService`/`SpecialtiesService`.
 */
export interface MedicConfigurationService {
  /** The médico's current weekly schedule. Which acting role may view which médico's schedule is
   * enforced server-side by `MedicAccessGuard` (see `medicAccessRules.ts`). */
  getSchedule(medicId: string, accessToken: string): Promise<MedicScheduleBlockRecord[]>
  /** Replaces the médico's entire weekly schedule - an empty `blocks` array is valid and clears
   * it. Which acting role may do so for which médico depends on the current institution mode;
   * see `medicAccessRules.ts`. */
  replaceSchedule(medicId: string, blocks: ScheduleBlock[], accessToken: string): Promise<MedicScheduleBlockRecord[]>
  /** The specialties the médico currently has enabled, each with its own consultation duration. */
  getSpecialtyEnablements(medicId: string, accessToken: string): Promise<MedicSpecialtyEnablementRecord[]>
  /** Replaces the médico's entire set of enabled specialties - an empty array is valid and
   * disables every specialty for that médico. */
  replaceSpecialtyEnablements(
    medicId: string,
    enablements: SpecialtyEnablement[],
    accessToken: string,
  ): Promise<MedicSpecialtyEnablementRecord[]>
  /** The médico's current consulting room number (`null` if unassigned). `admin` may read any
   * médico's; a médico may read their own in either institution mode. */
  getConsultingRoomNumber(medicId: string, accessToken: string): Promise<ConsultingRoomNumber>
  /** Assigns the médico's consulting room number, or clears it with `null` - same
   * institution-mode-derived rule as the schedule/specialties writes. */
  assignConsultingRoomNumber(
    medicId: string,
    consultingRoomNumber: ConsultingRoomNumber,
    accessToken: string,
  ): Promise<ConsultingRoomNumber>
}
