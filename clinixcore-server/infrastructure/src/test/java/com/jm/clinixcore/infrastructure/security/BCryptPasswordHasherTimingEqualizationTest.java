package com.jm.clinixcore.infrastructure.security;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.jm.clinixcore.application.auth.AuthenticationService;
import com.jm.clinixcore.application.auth.InvalidCredentialsException;
import com.jm.clinixcore.application.auth.LoginRequest;
import com.jm.clinixcore.application.auth.TokenIssuer;
import com.jm.clinixcore.domain.PasswordHasher;
import com.jm.clinixcore.domain.Role;
import com.jm.clinixcore.domain.User;
import com.jm.clinixcore.domain.UserRepository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Proves {@code AuthenticationService}'s login-timing equalization against the real,
 * currently-wired {@link BCryptPasswordHasher} - never a mock. A previous round hardcoded a
 * BCrypt-formatted placeholder hash string for the unknown-email path and then swapped the
 * hasher to Argon2id, which rejected that placeholder as malformed and failed in a fraction of a
 * millisecond instead of running the real, tens-of-milliseconds-or-more hashing computation -
 * reopening the exact email-enumeration timing side-channel this test guards against. Wiring the
 * real hasher here (rather than a mock that would have hidden that exact regression) means any
 * future hashing algorithm/parameter change that reintroduces this bug class fails this test
 * immediately instead of surfacing three review rounds later.
 */
class BCryptPasswordHasherTimingEqualizationTest {

    private static final String REGISTERED_EMAIL = "registered@clinixcore.local";
    private static final String CORRECT_RAW_PASSWORD = "Correct-Password-1!";
    private static final String WRONG_RAW_PASSWORD = "Wrong-Password-1!";
    private static final String UNKNOWN_EMAIL = "unknown@clinixcore.local";
    private static final int TIMING_SAMPLE_ITERATIONS = 5;

    // Generous on purpose: this isn't trying to prove the two paths cost exactly the same (BCrypt
    // has natural run-to-run jitter), only that they're in the same ballpark rather than the
    // ~150x gap the Argon2id-placeholder-format-mismatch regression actually produced.
    private static final double MAX_ACCEPTABLE_TIMING_RATIO = 3.0;

    private final PasswordHasher passwordHasher = new BCryptPasswordHasher();
    private final User registeredUser = new User(UUID.randomUUID(), REGISTERED_EMAIL,
        passwordHasher.hash(CORRECT_RAW_PASSWORD), Role.MEDIC);
    private final AuthenticationService authenticationService = new AuthenticationService(
        new SingleUserRepository(registeredUser), passwordHasher, new StubTokenIssuer());

    @Test
    void given_unknownEmail_when_login_then_throwsSameExceptionAsKnownEmailWrongPassword() {
        // Given
        LoginRequest unknownEmailRequest = new LoginRequest(UNKNOWN_EMAIL, CORRECT_RAW_PASSWORD);
        LoginRequest wrongPasswordRequest = new LoginRequest(REGISTERED_EMAIL, WRONG_RAW_PASSWORD);

        // When / Then
        // A format/algorithm mismatch on the timing-equalization path (the exact previous
        // regression) would surface here as some other exception instead of this one.
        assertThatThrownBy(() -> authenticationService.login(unknownEmailRequest))
            .isInstanceOf(InvalidCredentialsException.class);
        assertThatThrownBy(() -> authenticationService.login(wrongPasswordRequest))
            .isInstanceOf(InvalidCredentialsException.class);
    }

    @Test
    void given_unknownEmailAndKnownEmailWrongPassword_when_login_then_costRoughlyTheSame() {
        // Given / When
        long unknownEmailDurationNanos = averageLoginDurationNanos(
            new LoginRequest(UNKNOWN_EMAIL, CORRECT_RAW_PASSWORD));
        long wrongPasswordDurationNanos = averageLoginDurationNanos(
            new LoginRequest(REGISTERED_EMAIL, WRONG_RAW_PASSWORD));

        // Then
        double timingRatio = ((double) Math.max(unknownEmailDurationNanos, wrongPasswordDurationNanos))
            / Math.min(unknownEmailDurationNanos, wrongPasswordDurationNanos);
        assertThat(timingRatio).isLessThan(MAX_ACCEPTABLE_TIMING_RATIO);
    }

    private long averageLoginDurationNanos(LoginRequest request) {
        long totalDurationNanos = 0;
        for (int sampleIndex = 0; sampleIndex < TIMING_SAMPLE_ITERATIONS; sampleIndex++) {
            long startNanos = System.nanoTime();
            try {
                authenticationService.login(request);
            } catch (InvalidCredentialsException expectedForBothTimedPaths) {
                // Expected for both paths under measurement here - the other test asserts on it.
            }
            totalDurationNanos += System.nanoTime() - startNanos;
        }
        return totalDurationNanos / TIMING_SAMPLE_ITERATIONS;
    }

    private record SingleUserRepository(User registeredUser) implements UserRepository {

        @Override
        public Optional<User> findByEmail(String email) {
            return email.equals(registeredUser.email()) ? Optional.of(registeredUser) : Optional.empty();
        }

        @Override
        public User save(User user) {
            throw new UnsupportedOperationException("Not needed by this test");
        }

        @Override
        public boolean existsAny() {
            throw new UnsupportedOperationException("Not needed by this test");
        }

    }

    private static final class StubTokenIssuer implements TokenIssuer {

        @Override
        public String issue(User user) {
            return "stub-token";
        }

    }

}
