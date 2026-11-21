package com.jm.clinixcore.api;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

@Import(TestcontainersConfiguration.class)
@SpringBootTest(properties = {
    "app.bootstrap.sys-admin.email=sysadmin@clinixcore.local",
    "app.bootstrap.sys-admin.password=Context-Loads-Test-Pass1!",
    "app.security.jwt.secret=context-loads-test-only-jwt-signing-secret-at-least-32-bytes"
})
class ApplicationTests {

    @Test
    void contextLoads() {
    }

}
