# Sources

Official documentation consulted for a specific task, beyond what's already indexed in
[docs/conventions/backend/sources.md](conventions/backend/sources.md). Created per
[sources-policy](conventions/sources-policy.md) the first time it was actually needed: the
authentication/authorization task (self-issued JWT, Spring Security method/request security,
actuator lockdown).

## Spring Security - self-issued/self-validated JWT

- OAuth2 Resource Server, JWT support overview, and "Trusting a Single Symmetric Key" (the
  locally-held-key pattern used here, no external issuer/JWK-set endpoint):
  <https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html>
- `NimbusJwtEncoder`/`NimbusJwtDecoder` javadoc (`withSecretKey` builders, default/allowed MAC
  algorithms, minimum key length):
  <https://docs.spring.io/spring-security/site/docs/current/api/org/springframework/security/oauth2/jwt/NimbusJwtEncoder.html>
  <https://docs.spring.io/spring-security/site/docs/current/api/org/springframework/security/oauth2/jwt/NimbusJwtDecoder.html>
- `JwtEncoderParameters`/`JwtClaimsSet`/`JwsHeader`/`Jwt` javadoc (claim builder methods,
  `getIssuer()` returning `java.net.URL`):
  <https://docs.spring.io/spring-security/site/docs/current/api/org/springframework/security/oauth2/jwt/JwtClaimsSet.Builder.html>
- OAuth2 overview page confirming Spring Security provides `JwtEncoder`/`NimbusJwtEncoder` but no
  token-minting endpoint of its own (i.e. the login endpoint and its use case are this app's own
  code, per this project's "no external identity provider" constraint):
  <https://docs.spring.io/spring-security/reference/servlet/oauth2/index.html>
- `JwtAuthenticationConverter`/`JwtGrantedAuthoritiesConverter` (mapping a custom claim to
  `ROLE_`-prefixed authorities) - method-security reference and javadoc:
  <https://docs.spring.io/spring-security/reference/servlet/authorization/method-security.html>
  <https://docs.spring.io/spring-security/site/docs/current/api/org/springframework/security/oauth2/server/resource/authentication/JwtGrantedAuthoritiesConverter.html>
- Password storage (`BCryptPasswordEncoder`, `spring-security-crypto` artifact; the
  `BCryptPasswordEncoder(int strength)` constructor used for strength 12 verified directly
  against the resolved `spring-security-crypto-7.2.0.jar` on the classpath via `javap`, since the
  artifact's sources jar isn't published for this version):
  <https://docs.spring.io/spring-security/site/docs/current/api/org/springframework/security/crypto/bcrypt/BCryptPasswordEncoder.html>
- `AuthorizationDeniedException extends AccessDeniedException` (so one `@ExceptionHandler`
  covers both filter-chain and `@PreAuthorize` denials):
  <https://docs.spring.io/spring-security/site/docs/current/api/org/springframework/security/authorization/AuthorizationDeniedException.html>

## Spring Boot Actuator - securing endpoints

- "Securing HTTP Endpoints" (the `EndpointRequest.to(...)`/`toAnyEndpoint()` pattern used to
  keep `/actuator/health` and `/actuator/info` public while gating every other actuator endpoint
  behind `hasRole(...)`), including the Boot 4.x package rename to
  `org.springframework.boot.security.autoconfigure.actuate.web.servlet.EndpointRequest`:
  <https://docs.spring.io/spring-boot/reference/actuator/endpoints.html>

## Spring Boot 4 / Jackson 3 package changes (verified against the actual jars, not assumed)

- Jackson 3 is Spring Boot 4's default JSON library; `ObjectMapper` now lives under
  `tools.jackson.databind`, not `com.fasterxml.jackson.databind`:
  <https://docs.spring.io/spring-boot/reference/features/json.html>
- `EntityScan` moved to `org.springframework.boot.persistence.autoconfigure.EntityScan` (verified
  directly against the `spring-boot-persistence-4.2.0.jar` contents, since the old
  `org.springframework.boot.autoconfigure.domain` package no longer exists in this version).
- `TestRestTemplate` moved to `org.springframework.boot.resttestclient.TestRestTemplate`; the
  recommended approach for a full running-server test in this version is `RestTestClient` +
  `@AutoConfigureRestTestClient` instead:
  <https://docs.spring.io/spring-boot/reference/testing/spring-boot-applications.html>
- `RestTestClient` and its nested `RequestBodySpec`/`ResponseSpec`/`BodyContentSpec`/`BodySpec`
  javadoc (request/response builder methods used in the integration test):
  <https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/test/web/servlet/client/RestTestClient.html>

## Maven Central - exact artifact coordinates (verified, not assumed)

- `spring-boot-starter-security-oauth2-resource-server` (the current, non-deprecated starter
  name in this Boot version, replacing `spring-boot-starter-oauth2-resource-server`) and its
  transitive `spring-security-oauth2-jose`/`spring-security-oauth2-resource-server` dependencies:
  <https://repo1.maven.org/maven2/org/springframework/boot/spring-boot-starter-security-oauth2-resource-server/4.2.0/spring-boot-starter-security-oauth2-resource-server-4.2.0.pom>
- `spring-security-crypto` version management via the `spring-security-bom` import in
  `spring-boot-dependencies`:
  <https://repo1.maven.org/maven2/org/springframework/boot/spring-boot-dependencies/4.2.0/spring-boot-dependencies-4.2.0.pom>
- `org.owasp:dependency-check-maven` latest release coordinate (12.1.3), confirmed via the
  Maven Central search API:
  <https://search.maven.org/solrsearch/select?q=g:org.owasp+AND+a:dependency-check-maven>

## OWASP dependency-check-maven - suppression file format

- "Suppressing False Positives" (the `<suppressions>`/`<suppress>` schema used by
  `dependency-check-suppressions.xml`, schema version `1.3` for this plugin release):
  <https://jeremylong.github.io/DependencyCheck/general/suppression.html>
