package com.jm.clinixcore.api.bootstrap;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Typed binding for {@code app.bootstrap.sys-admin.*} - the credentials used to create the
 * very first {@code SYS_ADMIN} account, per docs/PROJECT.md section 2.
 */
@ConfigurationProperties(prefix = "app.bootstrap.sys-admin")
public record SysAdminBootstrapProperties(String email, String password) {

}
