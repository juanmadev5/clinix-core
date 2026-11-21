package com.jm.clinixcore.api.bootstrap;

import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.stereotype.Component;

import com.jm.clinixcore.domain.PasswordHasher;
import com.jm.clinixcore.domain.Role;
import com.jm.clinixcore.domain.User;
import com.jm.clinixcore.domain.UserRepository;

/**
 * Solves the bootstrap problem docs/PROJECT.md leaves open: nothing short of this creates the
 * very first account, so nobody could ever log in otherwise. Runs once on startup and creates
 * exactly one {@code SYS_ADMIN} user from {@code app.bootstrap.sys-admin.*}, but only while no
 * user exists yet - every later startup is a no-op.
 */
@Component
@EnableConfigurationProperties(SysAdminBootstrapProperties.class)
class SysAdminBootstrapRunner implements ApplicationRunner {

    private static final Logger LOGGER = LoggerFactory.getLogger(SysAdminBootstrapRunner.class);

    private final UserRepository userRepository;
    private final PasswordHasher passwordHasher;
    private final SysAdminBootstrapProperties sysAdminBootstrapProperties;

    SysAdminBootstrapRunner(UserRepository userRepository, PasswordHasher passwordHasher,
            SysAdminBootstrapProperties sysAdminBootstrapProperties) {
        this.userRepository = userRepository;
        this.passwordHasher = passwordHasher;
        this.sysAdminBootstrapProperties = sysAdminBootstrapProperties;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (userRepository.existsAny()) {
            return;
        }
        String passwordHash = passwordHasher.hash(sysAdminBootstrapProperties.password());
        User sysAdmin = new User(UUID.randomUUID(), sysAdminBootstrapProperties.email(), passwordHash, Role.SYS_ADMIN);
        userRepository.save(sysAdmin);
        LOGGER.info("Bootstrapped the first SYS_ADMIN user: {}", sysAdminBootstrapProperties.email());
    }

}
