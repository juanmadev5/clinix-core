/**
 * Structural shape every clinix-core-server paginated list response shares (e.g.
 * `PagedResponseOfSpecialtyResponse`, `PagedResponseOfMedicScheduleBlockResponse`) - `page`/
 * `page_size`/`total_count` typed `number | string` because the OpenAPI schema generator widens
 * every int32 field that way even though the real runtime response always serializes a plain
 * JSON number, and `total_pages` optional since it's always present in practice but modeled as
 * optional in the generated schema.
 */
export interface PagedResponseDto<TItemDto> {
  items: TItemDto[]
  page: number | string
  page_size: number | string
  total_count: number | string
  total_pages?: number | string
}

/** The camelCase pagination view model every feature's list mapper produces. */
export interface PagedResult<TItem> {
  items: TItem[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
}

function toPageInteger(value: number | string): number {
  if (typeof value === 'string') {
    return Number.parseInt(value, 10)
  }
  return value
}

/**
 * Maps any paginated DTO response into its camelCase view-model page, applying `mapItem` to each
 * entry - shared by every feature's list mapper so the `page`/`page_size`/`total_count`/
 * `total_pages` normalization logic (including the defensive numeric-string handling above)
 * lives in exactly one place instead of being copied into each new paginated mapper.
 */
export function mapPagedResponse<TItemDto, TItem>(
  response: PagedResponseDto<TItemDto>,
  mapItem: (item: TItemDto) => TItem,
): PagedResult<TItem> {
  const totalCount = toPageInteger(response.total_count)
  const pageSize = toPageInteger(response.page_size)
  const totalPages =
    response.total_pages === undefined ? Math.ceil(totalCount / pageSize) : toPageInteger(response.total_pages)

  return {
    items: response.items.map(mapItem),
    page: toPageInteger(response.page),
    pageSize,
    totalCount,
    totalPages,
  }
}
