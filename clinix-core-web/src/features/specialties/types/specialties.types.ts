import type { components } from '../../../shared/api/generated-types'
import type { PagedResult } from '../../../shared/api/pagedResponse'

/**
 * Wire-format DTOs for `SpecialtiesController` - sourced from the generated OpenAPI schema
 * (`shared/api/generated-types.ts`), never hand-written, so they can never drift from
 * clinix-core-server's real contract.
 */
export type CreateSpecialtyRequestDto = components['schemas']['CreateSpecialtyRequest']
export type SpecialtyResponseDto = components['schemas']['SpecialtyResponse']
export type PagedSpecialtyResponseDto = components['schemas']['PagedResponseOfSpecialtyResponse']

/** An institution-defined specialty - the view model every specialties-feature response maps
 * down to. There's no global/fixed catalog - each institution defines its own, so `id`/`name` is
 * the entire shape. */
export interface Specialty {
  id: string
  name: string
}

/** The data the "create specialty" form collects - camelCase view model, mapped to
 * `CreateSpecialtyRequestDto` at the service boundary. */
export interface CreateSpecialtyInput {
  name: string
}

/** One page of the specialty listing - the view model `useSpecialtyList` exposes. */
export type SpecialtyListPage = PagedResult<Specialty>
