package com.jm.clinixcore.api.exception;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.jm.clinixcore.application.auth.InvalidCredentialsException;

/**
 * Single place where exceptions become HTTP responses, per
 * docs/conventions/backend/error-handling.md. Domain/application exception types and their
 * dedicated handlers are added here as business use cases that can actually throw them are
 * built; anything uncaught falls back to the generic 500 handler.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger LOGGER = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private static final String ERROR_CODE_PROPERTY = "code";
    private static final String FIELD_ERRORS_PROPERTY = "errors";
    private static final String UNEXPECTED_ERROR_CODE = "UNEXPECTED_ERROR";
    private static final String INVALID_CREDENTIALS_CODE = "INVALID_CREDENTIALS";
    private static final String ACCESS_DENIED_CODE = "ACCESS_DENIED";
    private static final String VALIDATION_ERROR_CODE = "VALIDATION_ERROR";

    @ExceptionHandler(InvalidCredentialsException.class)
    public ProblemDetail handleInvalidCredentials(InvalidCredentialsException exception) {
        LOGGER.warn("Failed login attempt: {}", exception.getMessage());
        ProblemDetail problemDetail = ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED,
            "Invalid email or password.");
        problemDetail.setTitle("Unauthorized");
        problemDetail.setProperty(ERROR_CODE_PROPERTY, INVALID_CREDENTIALS_CODE);
        return problemDetail;
    }

    /**
     * Also covers {@code AuthorizationDeniedException} ({@code @PreAuthorize} denials), which
     * extends this type.
     */
    @ExceptionHandler(AccessDeniedException.class)
    public ProblemDetail handleAccessDenied(AccessDeniedException exception) {
        LOGGER.warn("Access denied: {}", exception.getMessage());
        ProblemDetail problemDetail = ProblemDetail.forStatusAndDetail(HttpStatus.FORBIDDEN,
            "You do not have permission to access this resource.");
        problemDetail.setTitle("Forbidden");
        problemDetail.setProperty(ERROR_CODE_PROPERTY, ACCESS_DENIED_CODE);
        return problemDetail;
    }

    /**
     * {@code MethodArgumentNotValidException} wraps a {@code BindingResult} whose
     * {@code FieldError.toString()} embeds the rejected value itself - fine for a malformed
     * email today, but a future password-shape constraint (e.g. {@code @Size} on a password
     * field) would otherwise write the raw password to the server log in cleartext. Every
     * field error is projected into {@link FieldValidationError} (field name + default message
     * only) before it reaches either the log or the response body; {@code getRejectedValue()}
     * is never called on this path.
     */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail handleValidationFailure(MethodArgumentNotValidException exception) {
        List<FieldValidationError> fieldErrors = exception.getBindingResult().getFieldErrors().stream()
            .map(fieldError -> new FieldValidationError(fieldError.getField(), fieldError.getDefaultMessage()))
            .toList();
        LOGGER.warn("Request validation failed: {}", fieldErrors);
        ProblemDetail problemDetail = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST,
            "The request contains invalid fields.");
        problemDetail.setTitle("Bad Request");
        problemDetail.setProperty(ERROR_CODE_PROPERTY, VALIDATION_ERROR_CODE);
        problemDetail.setProperty(FIELD_ERRORS_PROPERTY, fieldErrors);
        return problemDetail;
    }

    @ExceptionHandler(Exception.class)
    public ProblemDetail handleUnexpectedException(Exception exception) {
        LOGGER.error("Unhandled exception while processing request", exception);
        ProblemDetail problemDetail = ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR,
            "An unexpected error occurred while processing the request.");
        problemDetail.setTitle("Internal Server Error");
        problemDetail.setProperty(ERROR_CODE_PROPERTY, UNEXPECTED_ERROR_CODE);
        return problemDetail;
    }

}
