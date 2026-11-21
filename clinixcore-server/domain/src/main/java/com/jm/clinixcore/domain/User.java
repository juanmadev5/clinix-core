package com.jm.clinixcore.domain;

import java.util.UUID;

/**
 * A ClinixCore account. {@code passwordHash} is an opaque string from this layer's point of
 * view - domain code never knows or cares which hashing scheme produced it, see
 * {@link PasswordHasher}.
 */
public record User(UUID id, String email, String passwordHash, Role role) {

}
