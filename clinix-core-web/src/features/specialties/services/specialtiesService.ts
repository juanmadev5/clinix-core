import type { CreateSpecialtyInput, Specialty, SpecialtyListPage } from '../types/specialties.types'

/**
 * One method per `clinix-core-server` `SpecialtiesController` endpoint this feature needs.
 * `HttpSpecialtiesService` is the real `fetch`-based implementation; any future alternative
 * implementation satisfies this exact same interface, so swapping one for the other is a
 * one-line change in `services/index.ts` - no hook or component changes.
 *
 * Every method takes the acting user's `accessToken` explicitly, same convention as
 * `UsersService`, so this feature's services stay free of any dependency on `features/auth`
 * beyond the shared `Role` type used by `specialtyAccessRules.ts`.
 */
export interface SpecialtiesService {
  /** Lists institution-defined specialties, paginated - any of `admin`, `medic`, `reception` may
   * call this (no finer-grained read rule). */
  listSpecialties(page: number, pageSize: number, accessToken: string): Promise<SpecialtyListPage>
  /** Creates a new specialty. Which acting role is actually allowed depends on the current
   * institution mode (clinic vs. independent) - a rule this client can't fully pre-check without
   * a dedicated endpoint, so a disallowed attempt still rejects server-side with
   * `SPECIALTY_CREATION_NOT_ALLOWED` (see `specialtyAccessRules.ts`). */
  createSpecialty(input: CreateSpecialtyInput, accessToken: string): Promise<Specialty>
}
