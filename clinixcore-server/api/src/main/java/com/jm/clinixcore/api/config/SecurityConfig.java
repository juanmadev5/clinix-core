package com.jm.clinixcore.api.config;

import org.springframework.boot.security.autoconfigure.actuate.web.servlet.EndpointRequest;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandler;

import com.jm.clinixcore.domain.Role;

/**
 * The real access-control model: a stateless, self-issued-JWT resource server (see
 * {@link JwtConfig}). {@code /actuator/health} and {@code /actuator/info} stay public (infra
 * health checks); every other actuator endpoint requires an authenticated {@code SYS_ADMIN},
 * per docs/PROJECT.md's dedicated observability panel. Swagger/OpenAPI and the login endpoint
 * are public; everything else requires authentication.
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private static final String[] PUBLIC_ACTUATOR_ENDPOINTS = {"health", "info"};

    private static final String[] OPENAPI_PATHS = {
        "/v3/api-docs/**",
        "/swagger-ui/**",
        "/swagger-ui.html"
    };

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, JwtAuthenticationConverter jwtAuthenticationConverter,
            AuthenticationEntryPoint authenticationEntryPoint, AccessDeniedHandler accessDeniedHandler)
            throws Exception {
        http
            // Stateless REST API, bearer tokens only - no browser session/cookie-based auth,
            // so CSRF protection doesn't apply.
            .csrf(csrf -> csrf.disable())
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(requests -> requests
                .requestMatchers(EndpointRequest.to(PUBLIC_ACTUATOR_ENDPOINTS)).permitAll()
                .requestMatchers(EndpointRequest.toAnyEndpoint()).hasRole(Role.SYS_ADMIN.name())
                .requestMatchers(ApiPaths.AUTH_BASE_PATH + "/**").permitAll()
                .requestMatchers(OPENAPI_PATHS).permitAll()
                .anyRequest().authenticated())
            .oauth2ResourceServer(oauth2 -> oauth2
                .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter)))
            .exceptionHandling(handling -> handling
                .authenticationEntryPoint(authenticationEntryPoint)
                .accessDeniedHandler(accessDeniedHandler));
        return http.build();
    }

}
