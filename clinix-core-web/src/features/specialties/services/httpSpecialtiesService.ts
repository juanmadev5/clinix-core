import { apiRequest } from '../../../shared/api/httpClient'
import type { PagedSpecialtyResponseDto, SpecialtyResponseDto } from '../types/specialties.types'
import type { CreateSpecialtyInput, Specialty, SpecialtyListPage } from '../types/specialties.types'
import {
  mapCreateSpecialtyInputToRequest,
  mapSpecialtyListResponseToPage,
  mapSpecialtyResponseToSpecialty,
} from './specialtiesMapper'
import type { SpecialtiesService } from './specialtiesService'

const SPECIALTIES_PATH = '/api/v1/specialties'

/**
 * Real implementation of {@link SpecialtiesService} - calls clinix-core-server's documented
 * `SpecialtiesController` endpoints through the shared API client, which already normalizes any
 * non-2xx response (permission denial, validation failure, conflict, rate limit) into an
 * `AppError`.
 */
export class HttpSpecialtiesService implements SpecialtiesService {
  async listSpecialties(page: number, pageSize: number, accessToken: string): Promise<SpecialtyListPage> {
    const queryString = new URLSearchParams({ page: String(page), page_size: String(pageSize) }).toString()
    const response = await apiRequest<PagedSpecialtyResponseDto>({
      method: 'GET',
      path: `${SPECIALTIES_PATH}?${queryString}`,
      accessToken,
    })
    return mapSpecialtyListResponseToPage(response)
  }

  async createSpecialty(input: CreateSpecialtyInput, accessToken: string): Promise<Specialty> {
    const response = await apiRequest<SpecialtyResponseDto>({
      method: 'POST',
      path: SPECIALTIES_PATH,
      body: mapCreateSpecialtyInputToRequest(input),
      accessToken,
    })
    return mapSpecialtyResponseToSpecialty(response)
  }
}
