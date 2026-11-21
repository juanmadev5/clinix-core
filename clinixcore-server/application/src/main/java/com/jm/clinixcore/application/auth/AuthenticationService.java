package com.jm.clinixcore.application.auth;

import java.util.Optional;

import com.jm.clinixcore.domain.PasswordHasher;
import com.jm.clinixcore.domain.User;
import com.jm.clinixcore.domain.UserRepository;

/**
 * The login use case: validates credentials against the stored {@link User}, then issues an
 * access token for it.
 */
public class AuthenticationService {

    private static final String BEARER_TOKEN_TYPE = "Bearer";

    // Not tied to any real account - hashed (and the result discarded) whenever the email isn't
    // registered, so an unknown-email login costs exactly as much as a known-email/wrong-password
    // one. Without this, Optional.filter's short-circuiting skips the hashing work entirely for an
    // unknown email, and the resulting timing difference is a scriptable oracle for enumerating
    // registered emails even though both cases return the identical exception/response. Running
    // the real, currently-configured PasswordHasher.hash(...) (rather than matches(...) against a
    // precomputed hash string) means this equalization can never drift out of sync with whatever
    // hashing algorithm/parameters are wired in, now or after a future change.
    private static final String TIMING_EQUALIZATION_DUMMY_PASSWORD = "timing-equalization-dummy-password";

    private final UserRepository userRepository;
    private final PasswordHasher passwordHasher;
    private final TokenIssuer tokenIssuer;

    public AuthenticationService(UserRepository userRepository, PasswordHasher passwordHasher,
            TokenIssuer tokenIssuer) {
        this.userRepository = userRepository;
        this.passwordHasher = passwordHasher;
        this.tokenIssuer = tokenIssuer;
    }

    public LoginResponse login(LoginRequest request) {
        Optional<User> maybeUser = userRepository.findByEmail(request.email());
        boolean passwordMatches = maybeUser.isPresent()
            ? passwordHasher.matches(request.password(), maybeUser.get().passwordHash())
            : equalizeTimingForUnknownEmail();
        User user = maybeUser.filter(ignoredCandidate -> passwordMatches)
            .orElseThrow(() -> invalidCredentials(request.email()));
        String accessToken = tokenIssuer.issue(user);
        return new LoginResponse(accessToken, BEARER_TOKEN_TYPE);
    }

    private boolean equalizeTimingForUnknownEmail() {
        passwordHasher.hash(TIMING_EQUALIZATION_DUMMY_PASSWORD);
        return false;
    }

    private static InvalidCredentialsException invalidCredentials(String email) {
        return new InvalidCredentialsException("Invalid credentials for email: " + email);
    }

}
