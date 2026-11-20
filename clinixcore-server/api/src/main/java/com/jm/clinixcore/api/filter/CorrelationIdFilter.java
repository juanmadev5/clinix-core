package com.jm.clinixcore.api.filter;

import java.io.IOException;
import java.util.UUID;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Reads {@value #CORRELATION_ID_HEADER} from the incoming request, generating one when the
 * client didn't send it. Pushes it to SLF4J's MDC for the request's lifetime so every log line
 * emitted while handling it traces back to the same request, echoes it on the response, and
 * clears the MDC entry once the request is done so it never leaks into a pooled thread handling
 * an unrelated request.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class CorrelationIdFilter extends OncePerRequestFilter {

    public static final String CORRELATION_ID_HEADER = "X-Correlation-Id";
    public static final String CORRELATION_ID_MDC_KEY = "correlationId";

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {
        String correlationId = resolveCorrelationId(request);
        MDC.put(CORRELATION_ID_MDC_KEY, correlationId);
        response.setHeader(CORRELATION_ID_HEADER, correlationId);
        try {
            filterChain.doFilter(request, response);
        } finally {
            MDC.remove(CORRELATION_ID_MDC_KEY);
        }
    }

    private String resolveCorrelationId(HttpServletRequest request) {
        String requestedCorrelationId = request.getHeader(CORRELATION_ID_HEADER);
        if (requestedCorrelationId != null && !requestedCorrelationId.isBlank()) {
            return requestedCorrelationId;
        }
        return UUID.randomUUID().toString();
    }

}
