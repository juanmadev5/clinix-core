package com.jm.clinixcore.infrastructure.user;

import java.util.Optional;

import org.springframework.stereotype.Repository;

import com.jm.clinixcore.domain.User;
import com.jm.clinixcore.domain.UserRepository;

/**
 * Adapts the {@code domain} {@link UserRepository} port to Spring Data JPA, converting between
 * the plain {@link User} and the {@link UserJpaEntity} it's persisted as.
 */
@Repository
class UserRepositoryImpl implements UserRepository {

    private final UserJpaRepository userJpaRepository;

    UserRepositoryImpl(UserJpaRepository userJpaRepository) {
        this.userJpaRepository = userJpaRepository;
    }

    @Override
    public Optional<User> findByEmail(String email) {
        return userJpaRepository.findByEmail(email).map(UserRepositoryImpl::toDomain);
    }

    @Override
    public User save(User user) {
        return toDomain(userJpaRepository.save(toEntity(user)));
    }

    @Override
    public boolean existsAny() {
        return userJpaRepository.count() > 0;
    }

    private static User toDomain(UserJpaEntity entity) {
        return new User(entity.getId(), entity.getEmail(), entity.getPasswordHash(), entity.getRole());
    }

    private static UserJpaEntity toEntity(User user) {
        UserJpaEntity entity = new UserJpaEntity();
        entity.setId(user.id());
        entity.setEmail(user.email());
        entity.setPasswordHash(user.passwordHash());
        entity.setRole(user.role());
        return entity;
    }

}
