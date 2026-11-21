package com.jm.clinixcore.application.auth;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.jm.clinixcore.domain.PasswordHasher;
import com.jm.clinixcore.domain.Role;
import com.jm.clinixcore.domain.User;
import com.jm.clinixcore.domain.UserRepository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthenticationServiceTest {

    private static final String EMAIL = "medic@clinixcore.local";
    private static final String RAW_PASSWORD = "correct-password";
    private static final String PASSWORD_HASH = "hashed-password";
    private static final String ISSUED_TOKEN = "issued-jwt";

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordHasher passwordHasher;

    @Mock
    private TokenIssuer tokenIssuer;

    @InjectMocks
    private AuthenticationService authenticationService;

    @Test
    void given_validCredentials_when_login_then_returnsIssuedAccessToken() {
        // Given
        User user = new User(UUID.randomUUID(), EMAIL, PASSWORD_HASH, Role.MEDIC);
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(user));
        when(passwordHasher.matches(RAW_PASSWORD, PASSWORD_HASH)).thenReturn(true);
        when(tokenIssuer.issue(user)).thenReturn(ISSUED_TOKEN);

        // When
        LoginResponse response = authenticationService.login(new LoginRequest(EMAIL, RAW_PASSWORD));

        // Then
        assertThat(response.accessToken()).isEqualTo(ISSUED_TOKEN);
        assertThat(response.tokenType()).isEqualTo("Bearer");
    }

    @Test
    void given_wrongPassword_when_login_then_throwsInvalidCredentialsException() {
        // Given
        User user = new User(UUID.randomUUID(), EMAIL, PASSWORD_HASH, Role.MEDIC);
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(user));
        when(passwordHasher.matches("wrong-password", PASSWORD_HASH)).thenReturn(false);

        // When
        LoginRequest request = new LoginRequest(EMAIL, "wrong-password");

        // Then
        assertThatThrownBy(() -> authenticationService.login(request))
            .isInstanceOf(InvalidCredentialsException.class);
    }

    @Test
    void given_unknownEmail_when_login_then_throwsInvalidCredentialsException() {
        // Given
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.empty());

        // When
        LoginRequest request = new LoginRequest(EMAIL, RAW_PASSWORD);

        // Then
        // This also exercises the timing-equalization path: AuthenticationService still calls
        // passwordHasher.hash(...) on a fixed dummy password even though there's no User to
        // compare against, so an unknown email costs the same as a known-email/wrong-password
        // attempt and isn't a scriptable timing oracle. The verify below confirms that call
        // actually happens, rather than being short-circuited away, and that matches(...) is
        // never reached (there's no stored hash to compare against for an unknown email).
        assertThatThrownBy(() -> authenticationService.login(request))
            .isInstanceOf(InvalidCredentialsException.class);
        verify(passwordHasher).hash(anyString());
        verify(passwordHasher, never()).matches(anyString(), anyString());
    }

}
