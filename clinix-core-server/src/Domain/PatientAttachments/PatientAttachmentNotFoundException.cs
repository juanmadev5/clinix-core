namespace ClinixCore.Domain.PatientAttachments;

/// <summary>
/// Thrown when an attachment id doesn't resolve to an existing <see cref="PatientAttachment"/>, or
/// resolves to one belonging to a different patient than the one requested - both cases are
/// treated identically so a caller can never distinguish them by response, the same precedent
/// <see cref="ClinixCore.Domain.PatientMedicalBackground.PatientMedicalBackgroundEntryNotFoundException"/>
/// already settled.
/// </summary>
public sealed class PatientAttachmentNotFoundException() : Exception("The requested patient attachment does not exist.");
