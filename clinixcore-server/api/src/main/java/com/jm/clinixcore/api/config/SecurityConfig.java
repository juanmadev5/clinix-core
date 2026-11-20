package com.jm.clinixcore.api.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.web.SecurityFilterChain;

/**
 * Temporary, permissive security configuration: permits every request so this module can be
 * verified end to end before the self-issued-JWT Spring Security setup (login endpoint,
 * {@code User}/{@code Role}-backed authentication, bearer token filter) lands in a later task.
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            // Stateless REST API, no browser session/cookie-based auth - CSRF protection doesn't apply.
            .csrf(csrf -> csrf.disable())
            .authorizeHttpRequests(requests -> requests.anyRequest().permitAll());
        return http.build();
    }

}
