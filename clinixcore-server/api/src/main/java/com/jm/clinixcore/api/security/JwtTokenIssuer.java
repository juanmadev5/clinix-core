package com.jm.clinixcore.api.security;

import java.time.Instant;

import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Component;

import com.jm.clinixcore.api.config.JwtProperties;
import com.jm.clinixcore.application.auth.TokenIssuer;
import com.jm.clinixcore.domain.User;

/**
 * Issues this app's self-signed JWTs via Spring Security's {@link JwtEncoder}, carrying the
 * user's id as the subject and their {@code Role} (by name) as a custom claim.
 */
@Component
class JwtTokenIssuer implements TokenIssuer {

    private final JwtEncoder jwtEncoder;
    private final JwtProperties jwtProperties;

    JwtTokenIssuer(JwtEncoder jwtEncoder, JwtProperties jwtProperties) {
        this.jwtEncoder = jwtEncoder;
        this.jwtProperties = jwtProperties;
    }

    @Override
    public String issue(User user) {
        Instant issuedAt = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
            .issuer(SecurityConstants.JWT_ISSUER)
            .issuedAt(issuedAt)
            .expiresAt(issuedAt.plus(jwtProperties.expiration()))
            .subject(user.id().toString())
            .claim(SecurityConstants.ROLE_CLAIM, user.role().name())
            .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }

}
