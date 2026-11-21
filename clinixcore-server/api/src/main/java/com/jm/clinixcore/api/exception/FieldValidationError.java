package com.jm.clinixcore.api.exception;

/**
 * Safe, per-field validation error projection: the field name and the already-resolved,
 * human-readable default message only - deliberately never the rejected value itself, since
 * that value could be sensitive (e.g. a password on a future DTO) and this type is what ends
 * up in both the error response body and the log line in {@link GlobalExceptionHandler}.
 */
public record FieldValidationError(String field, String message) {

}
