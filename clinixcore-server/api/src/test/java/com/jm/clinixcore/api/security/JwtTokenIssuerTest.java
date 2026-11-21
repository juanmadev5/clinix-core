package com.jm.clinixcore.api.security;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

import javax.crypto.spec.SecretKeySpec;

import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

import com.jm.clinixcore.api.config.JwtProperties;
import com.jm.clinixcore.domain.Role;
import com.jm.clinixcore.domain.User;

import static org.assertj.core.api.Assertions.assertThat;

class JwtTokenIssuerTest {

    private static final String SIGNING_SECRET = "unit-test-only-signing-secret-at-least-32-bytes-long";

    private final JwtEncoder jwtEncoder = NimbusJwtEncoder.withSecretKey(signingKey())
        .algorithm(MacAlgorithm.HS256)
        .build();
    private final JwtDecoder jwtDecoder = NimbusJwtDecoder.withSecretKey(signingKey())
        .macAlgorithm(MacAlgorithm.HS256)
        .build();
    private final JwtProperties jwtProperties = new JwtProperties(SIGNING_SECRET, Duration.ofHours(1));
    private final JwtTokenIssuer jwtTokenIssuer = new JwtTokenIssuer(jwtEncoder, jwtProperties);

    @Test
    void given_user_when_issueThenDecode_then_tokenCarriesUserIdAsSubjectAndRoleClaim() {
        // Given
        User user = new User(UUID.randomUUID(), "medic@clinixcore.local", "hashed-password", Role.MEDIC);

        // When
        String token = jwtTokenIssuer.issue(user);
        Jwt decoded = jwtDecoder.decode(token);

        // Then
        assertThat(decoded.getSubject()).isEqualTo(user.id().toString());
        assertThat(decoded.getClaimAsString(SecurityConstants.ROLE_CLAIM)).isEqualTo(Role.MEDIC.name());
        assertThat(decoded.getIssuer()).hasToString(SecurityConstants.JWT_ISSUER);
        assertThat(decoded.getExpiresAt()).isAfter(Instant.now());
    }

    private static SecretKeySpec signingKey() {
        return new SecretKeySpec(SIGNING_SECRET.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
    }

}
