package com.jm.clinixcore.api.exception;

import java.lang.reflect.Method;
import java.util.HashMap;
import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.slf4j.LoggerFactory;
import org.springframework.core.MethodParameter;
import org.springframework.http.ProblemDetail;
import org.springframework.validation.FieldError;
import org.springframework.validation.MapBindingResult;
import org.springframework.web.bind.MethodArgumentNotValidException;

import com.jm.clinixcore.api.AuthController;
import com.jm.clinixcore.application.auth.LoginRequest;

import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Covers the blocking fix: a failed {@code @Valid} bean-validation check must never leak the
 * rejected field value into either the response body or the server log, per
 * docs/conventions/error-handling-principles.md's "never include sensitive data" rule.
 */
class GlobalExceptionHandlerTest {

    private static final String SENSITIVE_REJECTED_PASSWORD = "Super-Secret-Password-1!";
    private static final String REJECTED_FIELD = "password";
    private static final String FIELD_ERROR_MESSAGE = "must not be blank";
    private static final String ERRORS_PROPERTY = "errors";

    private final GlobalExceptionHandler globalExceptionHandler = new GlobalExceptionHandler();
    private final ListAppender<ILoggingEvent> logAppender = new ListAppender<>();
    private Logger exceptionHandlerLogger;

    @BeforeEach
    void attachLogAppender() {
        exceptionHandlerLogger = (Logger) LoggerFactory.getLogger(GlobalExceptionHandler.class);
        logAppender.start();
        exceptionHandlerLogger.addAppender(logAppender);
    }

    @AfterEach
    void detachLogAppender() {
        exceptionHandlerLogger.detachAppender(logAppender);
    }

    @Test
    void given_fieldErrorWithSensitiveRejectedValue_when_handlingValidationFailure_then_responseOmitsRejectedValue() {
        // Given
        MethodArgumentNotValidException exception = validationExceptionRejecting(SENSITIVE_REJECTED_PASSWORD);

        // When
        ProblemDetail problemDetail = globalExceptionHandler.handleValidationFailure(exception);

        // Then
        @SuppressWarnings("unchecked")
        List<FieldValidationError> fieldErrors = (List<FieldValidationError>) problemDetail.getProperties()
            .get(ERRORS_PROPERTY);
        assertThat(fieldErrors).containsExactly(new FieldValidationError(REJECTED_FIELD, FIELD_ERROR_MESSAGE));
    }

    @Test
    void given_fieldErrorWithSensitiveRejectedValue_when_handlingValidationFailure_then_logLineOmitsRejectedValue() {
        // Given
        MethodArgumentNotValidException exception = validationExceptionRejecting(SENSITIVE_REJECTED_PASSWORD);

        // When
        globalExceptionHandler.handleValidationFailure(exception);

        // Then
        String loggedMessage = logAppender.list.get(0).getFormattedMessage();
        assertThat(loggedMessage)
            .doesNotContain(SENSITIVE_REJECTED_PASSWORD)
            .contains(REJECTED_FIELD)
            .contains(FIELD_ERROR_MESSAGE);
    }

    private static MethodArgumentNotValidException validationExceptionRejecting(String rejectedValue) {
        MapBindingResult bindingResult = new MapBindingResult(new HashMap<>(), "loginRequest");
        bindingResult.addError(
            new FieldError("loginRequest", REJECTED_FIELD, rejectedValue, false, null, null, FIELD_ERROR_MESSAGE));
        return new MethodArgumentNotValidException(loginRequestMethodParameter(), bindingResult);
    }

    private static MethodParameter loginRequestMethodParameter() {
        try {
            Method loginMethod = AuthController.class.getMethod("login", LoginRequest.class);
            return new MethodParameter(loginMethod, 0);
        } catch (NoSuchMethodException exception) {
            throw new IllegalStateException(exception);
        }
    }

}
