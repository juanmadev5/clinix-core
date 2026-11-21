package com.jm.clinixcore.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.persistence.autoconfigure.EntityScan;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;

/**
 * Scans the whole {@code com.jm.clinixcore} base package so components declared in
 * domain/application/infrastructure are picked up alongside the api module's own.
 * {@code @EnableJpaRepositories}/{@code @EntityScan} need their own, separate base-package
 * declarations: Spring Data JPA's repository/entity scanning doesn't follow
 * {@code scanBasePackages} above.
 */
@SpringBootApplication(scanBasePackages = "com.jm.clinixcore")
@EnableJpaRepositories(basePackages = "com.jm.clinixcore.infrastructure")
@EntityScan(basePackages = "com.jm.clinixcore.infrastructure")
public class Application {

    public static void main(String[] args) {
        SpringApplication.run(Application.class, args);
    }

}
