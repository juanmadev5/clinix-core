namespace ClinixCore.Domain.Users;

/// <summary>
/// Criteria for querying user accounts - every field optional, narrowing the result as each is
/// supplied. <see cref="CreatedBy"/> is never client-supplied; it's set by the caller
/// (ClinixCore.Application.Users.UserListingService) to enforce the per-role visibility rule
/// (sys_admin and medic may only ever see accounts they themselves created), never by the
/// requesting user. <see cref="HasConsultingRoomNumber"/> narrows to accounts whose
/// <see cref="User.ConsultingRoomNumber"/> is (true) or isn't (false) assigned - what makes a
/// médico eligible for a display pasillo assignment.
/// </summary>
public sealed record UserListFilter(Role? Role, bool? IsActive, Guid? CreatedBy, bool? HasConsultingRoomNumber);
