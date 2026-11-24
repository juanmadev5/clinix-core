namespace ClinixCore.Application.PatientAccess;

public sealed record PatientAccessGrantResponse(Guid PatientId, Guid GranteeUserId, Guid GrantedBy, DateTimeOffset GrantedAt);
