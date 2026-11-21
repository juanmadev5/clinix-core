package com.jm.clinixcore.api.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.jm.clinixcore.application.auth.AuthenticationService;
import com.jm.clinixcore.application.auth.TokenIssuer;
import com.jm.clinixcore.domain.PasswordHasher;
import com.jm.clinixcore.domain.UserRepository;

/**
 * Wires the {@code application} layer's {@link AuthenticationService} as a Spring bean - it
 * can't self-register since {@code application} has no Spring on its classpath, per
 * docs/conventions/backend/architecture-principles.md.
 */
@Configuration
public class AuthConfig {

    @Bean
    AuthenticationService authenticationService(UserRepository userRepository, PasswordHasher passwordHasher,
            TokenIssuer tokenIssuer) {
        return new AuthenticationService(userRepository, passwordHasher, tokenIssuer);
    }

}
