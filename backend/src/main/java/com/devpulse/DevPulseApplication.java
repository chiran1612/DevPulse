package com.devpulse;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Java service entry point. Spring Boot discovers annotated components in this package
 * and starts the MVC servlet application. Scheduling activates ingestion and weekly jobs.
 * Default generated-password login is excluded because DevPulse uses its own JWT flow.
 */
@SpringBootApplication(
  exclude = org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration.class
)
@EnableScheduling
public class DevPulseApplication {

  public static void main(String[] args) {
    SpringApplication.run(DevPulseApplication.class, args);
  }
}
