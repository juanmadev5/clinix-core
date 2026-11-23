namespace ClinixCore.Application.Pagination;

/// <summary>
/// Default/max page size shared by every paginated collection endpoint.
/// </summary>
public static class PaginationDefaults
{
    public const int DefaultPageSize = 20;

    public const int MaxPageSize = 100;
}
