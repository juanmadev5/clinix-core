package com.jm.clinixcore.application.auth;

/**
 * Thrown by {@link AuthenticationService} when the submitted email/password pair doesn't match
 * an existing account - deliberately the same exception for "unknown email" and "wrong password"
 * so the client-facing response can't be used to enumerate which emails are registered.
 */
public class InvalidCredentialsException extends RuntimeException {

    public InvalidCredentialsException(String message) {
        super(message);
    }

}
