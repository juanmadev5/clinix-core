import type {
  ConsultingRoom,
  ConsultingRoomListPage,
  Corridor,
  CorridorEligibleMedicListPage,
  CorridorListPage,
  CreateCorridorInput,
  MedicCorridorAssignment,
  MedicCorridorAssignmentListPage,
} from '../types/corridors.types'

/**
 * One method per `clinix-core-server` endpoint this feature needs (`CorridorsController`,
 * `MedicCorridorAssignmentsController`, `GET /api/v1/medics/corridor-eligible`) - all
 * `display`-only. `HttpCorridorsService` is the real implementation; swapping it is a one-line
 * change in `services/index.ts`. Every method takes the acting user's `accessToken` explicitly,
 * same convention as every other feature service.
 */
export interface CorridorsService {
  /** Lists corridors, paginated, ordered by name. */
  listCorridors(page: number, pageSize: number, accessToken: string): Promise<CorridorListPage>
  createCorridor(input: CreateCorridorInput, accessToken: string): Promise<Corridor>
  /** Lists a corridor's consulting rooms, paginated, ordered by number. */
  listConsultingRooms(corridorId: string, page: number, pageSize: number, accessToken: string): Promise<ConsultingRoomListPage>
  createConsultingRoom(corridorId: string, number: number, accessToken: string): Promise<ConsultingRoom>
  /** Lists the médicos currently assigned to a corridor, paginated, most recently assigned first. */
  listMedicAssignments(
    corridorId: string,
    page: number,
    pageSize: number,
    accessToken: string,
  ): Promise<MedicCorridorAssignmentListPage>
  /** Assigns a médico to a corridor - silently moving them if they were assigned elsewhere. */
  assignMedic(corridorId: string, medicId: string, accessToken: string): Promise<MedicCorridorAssignment>
  /** Lists the médicos eligible for assignment (those with a consulting room number), paginated,
   * alphabetically by last/first name. */
  listCorridorEligibleMedics(page: number, pageSize: number, accessToken: string): Promise<CorridorEligibleMedicListPage>
}
