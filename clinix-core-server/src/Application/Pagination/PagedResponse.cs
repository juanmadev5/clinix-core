namespace ClinixCore.Application.Pagination;

/// <summary>
/// Shared paginated-collection envelope for every collection endpoint, one shape reused across
/// features rather than each one defining its own.
/// </summary>
public sealed record PagedResponse<TItem>(IReadOnlyList<TItem> Items, int Page, int PageSize, int TotalCount)
{
    public int TotalPages => PageSize <= 0 ? 0 : (int)Math.Ceiling(TotalCount / (double)PageSize);
}
