package com.jm.clinixcore.api;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureRestTestClient;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.client.EntityExchangeResult;
import org.springframework.test.web.servlet.client.RestTestClient;

import com.jm.clinixcore.application.auth.LoginRequest;
import com.jm.clinixcore.application.auth.LoginResponse;
import com.jm.clinixcore.domain.PasswordHasher;
import com.jm.clinixcore.domain.Role;
import com.jm.clinixcore.domain.User;
import com.jm.clinixcore.domain.UserRepository;

import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Boots the real app (Testcontainers Postgres/Redis) and exercises login + the locked-down
 * actuator endpoints end to end over real HTTP, per
 * docs/conventions/backend/testing.md's integration-test policy for authorization-sensitive
 * logic.
 */
@Import(TestcontainersConfiguration.class)
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
    "app.bootstrap.sys-admin.email=" + AuthIntegrationTest.SYS_ADMIN_EMAIL,
    "app.bootstrap.sys-admin.password=" + AuthIntegrationTest.SYS_ADMIN_PASSWORD,
    "app.security.jwt.secret=integration-test-only-jwt-signing-secret-at-least-32-bytes"
})
@AutoConfigureRestTestClient
class AuthIntegrationTest {

    static final String SYS_ADMIN_EMAIL = "sysadmin@clinixcore.local";
    static final String SYS_ADMIN_PASSWORD = "Integration-Test-Pass1!";

    private static final String MEDIC_EMAIL = "medic@clinixcore.local";
    private static final String MEDIC_PASSWORD = "Medic-Test-Pass1!";

    private static final String LOCKED_DOWN_ACTUATOR_ENDPOINT = "/actuator/metrics";
    private static final String MALFORMED_EMAIL = "not-an-email";

    @Autowired
    private RestTestClient restTestClient;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordHasher passwordHasher;

    @Test
    void given_bootstrapSysAdminCredentials_when_login_then_returnsAccessToken() {
        // Given / When
        LoginResponse response = login(SYS_ADMIN_EMAIL, SYS_ADMIN_PASSWORD);

        // Then
        assertThat(response.accessToken()).isNotBlank();
        assertThat(response.tokenType()).isEqualTo("Bearer");
    }

    @Test
    void given_sysAdminToken_when_requestingLockedDownActuatorEndpoint_then_succeeds() {
        // Given
        String accessToken = login(SYS_ADMIN_EMAIL, SYS_ADMIN_PASSWORD).accessToken();

        // When / Then
        restTestClient.get()
            .uri(LOCKED_DOWN_ACTUATOR_ENDPOINT)
            .header(HttpHeaders.AUTHORIZATION, bearer(accessToken))
            .exchange()
            .expectStatus().isOk();
    }

    @Test
    void given_nonSysAdminToken_when_requestingLockedDownActuatorEndpoint_then_returnsForbidden() {
        // Given
        givenMedicUserExists();
        String accessToken = login(MEDIC_EMAIL, MEDIC_PASSWORD).accessToken();

        // When / Then
        restTestClient.get()
            .uri(LOCKED_DOWN_ACTUATOR_ENDPOINT)
            .header(HttpHeaders.AUTHORIZATION, bearer(accessToken))
            .exchange()
            .expectStatus().isForbidden();
    }

    @Test
    void given_noToken_when_requestingLockedDownActuatorEndpoint_then_returnsUnauthorized() {
        // When / Then
        restTestClient.get()
            .uri(LOCKED_DOWN_ACTUATOR_ENDPOINT)
            .exchange()
            .expectStatus().isUnauthorized();
    }

    @Test
    void given_malformedEmail_when_login_then_returnsValidationErrorWithoutLeakingRejectedValue() {
        // When
        EntityExchangeResult<byte[]> result = restTestClient.post()
            .uri("/api/v1/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .body(new LoginRequest(MALFORMED_EMAIL, SYS_ADMIN_PASSWORD))
            .exchange()
            .expectStatus().isBadRequest()
            .expectBody()
            .returnResult();

        // Then
        String responseBody = new String(result.getResponseBody(), StandardCharsets.UTF_8);
        assertThat(responseBody).doesNotContain(MALFORMED_EMAIL).contains("VALIDATION_ERROR");
    }

    private void givenMedicUserExists() {
        User medic = new User(UUID.randomUUID(), MEDIC_EMAIL, passwordHasher.hash(MEDIC_PASSWORD), Role.MEDIC);
        userRepository.save(medic);
    }

    private LoginResponse login(String email, String password) {
        EntityExchangeResult<byte[]> result = restTestClient.post()
            .uri("/api/v1/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .body(new LoginRequest(email, password))
            .exchange()
            .expectStatus().isOk()
            .expectBody()
            .returnResult();
        return objectMapper.readValue(result.getResponseBody(), LoginResponse.class);
    }

    private static String bearer(String accessToken) {
        return "Bearer " + accessToken;
    }

}
