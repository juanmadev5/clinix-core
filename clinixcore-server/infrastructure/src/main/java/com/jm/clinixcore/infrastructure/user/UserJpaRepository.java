package com.jm.clinixcore.infrastructure.user;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Public, unlike the other adapters in this package. Kept public defensively against Spring
 * Data's JDK dynamic proxy needing to see this interface from its own classloader: a
 * package-private interface here reproducibly failed under {@code mvn spring-boot:run}'s own
 * plugin classloader setup, though not under the actual repackaged executable jar (Spring
 * Boot's fat-jar {@code LaunchedURLClassLoader} loads every module's classes in one shared
 * classloader, so there's no real module-boundary split in that deployment shape). No verified
 * failure mode exists for the latter - this is a defensive choice, not a settled cause.
 */
public interface UserJpaRepository extends JpaRepository<UserJpaEntity, UUID> {

    Optional<UserJpaEntity> findByEmail(String email);

}
