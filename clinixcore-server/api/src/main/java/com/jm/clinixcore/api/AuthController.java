package com.jm.clinixcore.api;

import jakarta.validation.Valid;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.jm.clinixcore.api.config.ApiPaths;
import com.jm.clinixcore.application.auth.AuthenticationService;
import com.jm.clinixcore.application.auth.LoginRequest;
import com.jm.clinixcore.application.auth.LoginResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;

/**
 * Authentication endpoints - pure Spring Security, no external identity provider. Issues this
 * app's own self-signed JWT on successful login.
 */
@RestController
@RequestMapping(ApiPaths.AUTH_BASE_PATH)
@Tag(name = "Auth", description = "Authentication endpoints")
public class AuthController {

    private static final Logger LOGGER = LoggerFactory.getLogger(AuthController.class);

    private final AuthenticationService authenticationService;

    public AuthController(AuthenticationService authenticationService) {
        this.authenticationService = authenticationService;
    }

    @PostMapping("/login")
    @Operation(summary = "Log in with email and password",
        description = "Authenticates the given credentials and returns a bearer JWT access token.")
    @ApiResponse(responseCode = "200", description = "Login succeeded.")
    @ApiResponse(responseCode = "400", description = "Malformed request body.")
    @ApiResponse(responseCode = "401", description = "Invalid email or password.")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        LoginResponse response = authenticationService.login(request);
        LOGGER.info("Successful login for user {}", request.email());
        return response;
    }

}
