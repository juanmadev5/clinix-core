namespace ClinixCore.Api.Authorization;

/// <summary>
/// Marks the one action that must stay reachable even while the acting account has a pending
/// forced password change - the dedicated change-password action itself. See
/// <see cref="AccountStatusAuthorizationFilter"/>.
/// </summary>
[AttributeUsage(AttributeTargets.Method)]
public sealed class ExemptFromPasswordChangeGateAttribute : Attribute;
