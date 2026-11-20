package com.jm.clinixcore.api.exception;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Single place where exceptions become HTTP responses, per
 * docs/conventions/backend/error-handling.md. Domain/application exception types and their
 * dedicated handlers are added here as business use cases that can actually throw them are
 * built; for now this only establishes the fallback for anything uncaught.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger LOGGER = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private static final String ERROR_CODE_PROPERTY = "code";
    private static final String UNEXPECTED_ERROR_CODE = "UNEXPECTED_ERROR";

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
