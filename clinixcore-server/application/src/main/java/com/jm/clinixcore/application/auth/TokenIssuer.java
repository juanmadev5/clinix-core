package com.jm.clinixcore.application.auth;

import com.jm.clinixcore.domain.User;

/**
 * Port over whatever token mechanism {@code api} actually issues (a self-signed JWT today).
 */
public interface TokenIssuer {

    String issue(User user);

}
