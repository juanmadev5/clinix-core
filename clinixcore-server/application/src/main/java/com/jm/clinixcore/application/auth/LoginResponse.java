package com.jm.clinixcore.application.auth;

/**
 * Result of a successful login: the bearer access token to send as
 * {@code Authorization: <tokenType> <accessToken>} on every subsequent request.
 */
public record LoginResponse(String accessToken, String tokenType) {

}
