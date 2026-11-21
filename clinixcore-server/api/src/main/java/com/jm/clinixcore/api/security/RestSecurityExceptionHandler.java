package com.jm.clinixcore.api.security;

import java.io.IOException;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

import tools.jackson.databind.ObjectMapper;

/**
 * Authentication/authorization failures raised by the security filter chain itself (rejected
 * before a request ever reaches a controller) never pass through
 * {@code GlobalExceptionHandler} - this is the equivalent boundary for them, so every error
 * response still follows the same RFC 7807 {@code ProblemDetail} shape.
 */
@Component
class RestSecurityExceptionHandler implements AuthenticationEntryPoint, AccessDeniedHandler {

    private static final Logger LOGGER = LoggerFactory.getLogger(RestSecurityExceptionHandler.class);

    private static final String ERROR_CODE_PROPERTY = "code";
    private static final String AUTHENTICATION_REQUIRED_CODE = "AUTHENTICATION_REQUIRED";
    private static final String ACCESS_DENIED_CODE = "ACCESS_DENIED";

    private final ObjectMapper objectMapper;

    RestSecurityExceptionHandler(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response,
            AuthenticationException authException) throws IOException {
        LOGGER.warn("Unauthenticated request to {}: {}", request.getRequestURI(), authException.getMessage());
        writeProblemDetail(response, HttpStatus.UNAUTHORIZED, "Unauthorized",
            "Authentication is required to access this resource.", AUTHENTICATION_REQUIRED_CODE);
    }

    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response,
            AccessDeniedException accessDeniedException) throws IOException {
        LOGGER.warn("Access denied for request to {}: {}", request.getRequestURI(), accessDeniedException.getMessage());
        writeProblemDetail(response, HttpStatus.FORBIDDEN, "Forbidden",
            "You do not have permission to access this resource.", ACCESS_DENIED_CODE);
    }

    private void writeProblemDetail(HttpServletResponse response, HttpStatus status, String title, String detail,
            String code) throws IOException {
        ProblemDetail problemDetail = ProblemDetail.forStatusAndDetail(status, detail);
        problemDetail.setTitle(title);
        problemDetail.setProperty(ERROR_CODE_PROPERTY, code);
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        objectMapper.writeValue(response.getWriter(), problemDetail);
    }

}
