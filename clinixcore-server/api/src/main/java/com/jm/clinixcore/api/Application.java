package com.jm.clinixcore.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Scans the whole {@code com.jm.clinixcore} base package so components declared in
 * domain/application/infrastructure are picked up alongside the api module's own.
 */
@SpringBootApplication(scanBasePackages = "com.jm.clinixcore")
public class Application {

    public static void main(String[] args) {
        SpringApplication.run(Application.class, args);
    }

}
