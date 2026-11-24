namespace ClinixCore.Domain.PatientAccess;

/// <summary>
/// Thrown when a grant insert loses a race against a concurrent request twice in a row - the first
/// loss is itself expected and handled by re-reading the winning row, but that row then vanishing
/// before the re-read (a concurrent revoke) and the retried insert losing a second race as well is
/// contention rare enough that it's surfaced as an error instead of retried indefinitely.
/// </summary>
public sealed class PatientAccessGrantConcurrencyException()
    : Exception("Could not grant patient access due to concurrent updates; please retry.");
