package com.jm.clinixcore.domain;

/**
 * Port over whatever password-hashing scheme {@code infrastructure} actually uses (BCrypt
 * today). Domain code only ever sees the resulting opaque hash, never the algorithm.
 */
public interface PasswordHasher {

    String hash(String rawPassword);

    boolean matches(String rawPassword, String hash);

}
