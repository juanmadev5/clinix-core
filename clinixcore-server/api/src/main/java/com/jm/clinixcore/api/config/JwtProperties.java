package com.jm.clinixcore.api.config;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Typed binding for {@code app.security.jwt.*}, per
 * docs/conventions/backend/coding-standards.md's Configuration & secrets section.
 */
@ConfigurationProperties(prefix = "app.security.jwt")
public record JwtProperties(String secret, Duration expiration) {

}
