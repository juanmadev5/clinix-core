import { mapPagedResponse } from '../../../shared/api/pagedResponse'
import type {
  CreateSpecialtyInput,
  CreateSpecialtyRequestDto,
  PagedSpecialtyResponseDto,
  Specialty,
  SpecialtyListPage,
  SpecialtyResponseDto,
} from '../types/specialties.types'

export function mapCreateSpecialtyInputToRequest(input: CreateSpecialtyInput): CreateSpecialtyRequestDto {
  return { name: input.name }
}

export function mapSpecialtyResponseToSpecialty(response: SpecialtyResponseDto): Specialty {
  return { id: response.specialty_id, name: response.name }
}

export function mapSpecialtyListResponseToPage(response: PagedSpecialtyResponseDto): SpecialtyListPage {
  return mapPagedResponse(response, mapSpecialtyResponseToSpecialty)
}
