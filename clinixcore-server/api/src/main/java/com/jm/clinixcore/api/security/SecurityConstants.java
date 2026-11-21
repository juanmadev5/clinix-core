package com.jm.clinixcore.api.security;

/**
 * JWT claim/authority naming shared between the token issuer and the resource-server
 * configuration that reads those same claims back.
 */
public final class SecurityConstants {

    /** Custom claim carrying the user's {@code domain.Role}, by name, never ordinal. */
    public static final String ROLE_CLAIM = "role";

    /** Idiomatic Spring Security prefix so {@code hasRole(...)} works without a custom scheme. */
    public static final String ROLE_AUTHORITY_PREFIX = "ROLE_";

    // Not a real, resolvable endpoint - this app never looks it up externally (no issuer-uri
    // JWT validation is configured, see JwtConfig). Needs to stay URL-shaped since
    // Jwt#getIssuer() parses the "iss" claim as a java.net.URL.
    public static final String JWT_ISSUER = "https://clinixcore-server";

    private SecurityConstants() {
    }

}
