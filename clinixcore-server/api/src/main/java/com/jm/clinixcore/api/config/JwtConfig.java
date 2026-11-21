package com.jm.clinixcore.api.config;

import java.nio.charset.StandardCharsets;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;

import com.jm.clinixcore.api.security.SecurityConstants;

/**
 * This app's self-issued/self-validated JWT setup: a {@code SecretKey} held only in this
 * process (never an external issuer/JWK-set endpoint), used to both sign ({@link JwtEncoder})
 * and verify ({@link JwtDecoder}) tokens via Spring Security's own Nimbus-backed JOSE support.
 */
@Configuration
@EnableConfigurationProperties(JwtProperties.class)
public class JwtConfig {

    private static final MacAlgorithm JWT_ALGORITHM = MacAlgorithm.HS256;
    private static final String HMAC_SHA_256 = "HmacSHA256";

    @Bean
    SecretKey jwtSigningKey(JwtProperties jwtProperties) {
        return new SecretKeySpec(jwtProperties.secret().getBytes(StandardCharsets.UTF_8), HMAC_SHA_256);
    }

    @Bean
    JwtEncoder jwtEncoder(SecretKey jwtSigningKey) {
        return NimbusJwtEncoder.withSecretKey(jwtSigningKey).algorithm(JWT_ALGORITHM).build();
    }

    @Bean
    JwtDecoder jwtDecoder(SecretKey jwtSigningKey) {
        return NimbusJwtDecoder.withSecretKey(jwtSigningKey).macAlgorithm(JWT_ALGORITHM).build();
    }

    /**
     * Maps the token's {@value SecurityConstants#ROLE_CLAIM} claim to a single
     * {@value SecurityConstants#ROLE_AUTHORITY_PREFIX}-prefixed authority, so
     * {@code hasRole(...)}/{@code @PreAuthorize("hasRole(...)")} work against it directly.
     */
    @Bean
    JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtGrantedAuthoritiesConverter grantedAuthoritiesConverter = new JwtGrantedAuthoritiesConverter();
        grantedAuthoritiesConverter.setAuthoritiesClaimName(SecurityConstants.ROLE_CLAIM);
        grantedAuthoritiesConverter.setAuthorityPrefix(SecurityConstants.ROLE_AUTHORITY_PREFIX);
        JwtAuthenticationConverter jwtAuthenticationConverter = new JwtAuthenticationConverter();
        jwtAuthenticationConverter.setJwtGrantedAuthoritiesConverter(grantedAuthoritiesConverter);
        return jwtAuthenticationConverter;
    }

}
