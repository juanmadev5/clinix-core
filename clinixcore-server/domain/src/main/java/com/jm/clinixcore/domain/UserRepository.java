package com.jm.clinixcore.domain;

import java.util.Optional;

/**
 * Persistence port for {@link User}, implemented by {@code infrastructure} against Postgres.
 */
public interface UserRepository {

    Optional<User> findByEmail(String email);

    User save(User user);

    /**
     * Whether any user already exists - used to decide whether the first {@code SYS_ADMIN}
     * still needs to be bootstrapped.
     */
    boolean existsAny();

}
