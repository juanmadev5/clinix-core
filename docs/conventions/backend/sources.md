# Sources — Backend (Spring Boot)

Curated index of official documentation for this stack. What counts as a source, and how to add one not listed here: [sources-policy](../sources-policy.md).

## Official domains

`docs.spring.io` (Spring Boot, Spring Data, Spring Security, Spring Framework) and each library's own docs domain below.

- Spring Boot reference: <https://docs.spring.io/spring-boot/index.html> · Maven plugin reference: <https://docs.spring.io/spring-boot/maven-plugin/>
- Spring Security reference (this project issues/validates its own JWTs — no external identity provider, see `docs/conventions/local-environment.md`): <https://docs.spring.io/spring-security/reference/index.html> · Method security: <https://docs.spring.io/spring-security/reference/servlet/authorization/method-security.html> · Password storage (`PasswordEncoder`/BCrypt): <https://docs.spring.io/spring-security/reference/features/authentication/password-storage.html>
- Spring Data JPA: <https://docs.spring.io/spring-data/jpa/reference/>
- Spring Data Redis: <https://docs.spring.io/spring-data/redis/reference/> · Spring Boot caching: <https://docs.spring.io/spring-boot/reference/io/caching.html>
- Bean Validation: <https://docs.spring.io/spring-framework/reference/core/validation/beanvalidation.html> · Jakarta Bean Validation 3.0 spec: <https://jakarta.ee/specifications/bean-validation/3.0/>
- Flyway: <https://documentation.red-gate.com/flyway>
- springdoc-openapi: <https://springdoc.org/>
- JUnit 5: <https://docs.junit.org/current/user-guide/>
- Mockito: <https://site.mockito.org/>
- AssertJ: <https://assertj.github.io/doc/>
- Testcontainers: <https://testcontainers.com/> · Postgres module: <https://java.testcontainers.org/modules/databases/postgres/>
- SLF4J: <https://www.slf4j.org/manual.html> · Logback: <https://logback.qos.ch/manual/index.html>
- OpenTelemetry (Java): <https://opentelemetry.io/docs/languages/java/>
- Checkstyle: <https://checkstyle.sourceforge.io/> · Maven Checkstyle Plugin: <https://maven.apache.org/plugins/maven-checkstyle-plugin/>
- RFC 7807 (Problem Details for HTTP APIs — check whether RFC 9457, which obsoletes it, should be adopted instead): <https://www.rfc-editor.org/rfc/rfc7807>

Given this project's Spring Boot/Java versions (4.2.0 / Java 25) are newer than what's commonly documented in older tutorials, **always verify exact artifact coordinates and config property names against the live `docs.spring.io` reference for this version** — never assume an artifact id or property name from memory or an older guide.
