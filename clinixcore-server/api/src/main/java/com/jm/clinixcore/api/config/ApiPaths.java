package com.jm.clinixcore.api.config;

/**
 * Route path constants shared between a controller's {@code @RequestMapping} and the security
 * rules that need to match the same path, so the two never drift apart.
 */
public final class ApiPaths {

    public static final String AUTH_BASE_PATH = "/api/v1/auth";

    private ApiPaths() {
    }

}
