package com.jm.clinixcore.application.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/**
 * Login credentials submitted to {@code POST /api/v1/auth/login}.
 */
public record LoginRequest(

    @NotBlank
    @Email
    String email,

    @NotBlank
    String password

) {

}
