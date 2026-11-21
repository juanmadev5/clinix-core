package com.jm.clinixcore.infrastructure.security;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

import com.jm.clinixcore.domain.PasswordHasher;

/**
 * Adapts the {@code domain} {@link PasswordHasher} port to Spring Security's BCrypt
 * implementation - the only place in the codebase that knows the hashing scheme is BCrypt.
 * Strength 12 (above the library's default of 10) for a stronger work factor while this stays a
 * plain BCrypt setup with no extra crypto-provider dependency.
 */
@Component
class BCryptPasswordHasher implements PasswordHasher {

    private static final int STRENGTH = 12;

    private final BCryptPasswordEncoder bCryptPasswordEncoder = new BCryptPasswordEncoder(STRENGTH);

    @Override
    public String hash(String rawPassword) {
        return bCryptPasswordEncoder.encode(rawPassword);
    }

    @Override
    public boolean matches(String rawPassword, String hash) {
        return bCryptPasswordEncoder.matches(rawPassword, hash);
    }

}
