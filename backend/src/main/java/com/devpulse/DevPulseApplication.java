// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import org.springframework.boot.SpringApplication for use in this class.
import org.springframework.boot.SpringApplication;
// Import org.springframework.boot.autoconfigure.SpringBootApplication for use in this class.
import org.springframework.boot.autoconfigure.SpringBootApplication;
// Import org.springframework.scheduling.annotation.EnableScheduling for use in this class.
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Java service entry point. Spring Boot discovers annotated components in this package
 * and starts the MVC servlet application. Scheduling activates ingestion and weekly jobs.
 * Default generated-password login is excluded because DevPulse uses its own JWT flow.
 */
// Validate or bind the following value using SpringBootApplication.
@SpringBootApplication(
  // Evaluate this part of the surrounding expression using the values shown here.
  exclude = org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration.class
// Close the preceding argument list.
)
// Enable the annotated ingestion and weekly-digest jobs.
@EnableScheduling
// Define DevPulseApplication and its dependencies and operations.
public class DevPulseApplication {

  // Accept command-line arguments at the Java application entry point.
  public static void main(String[] args) {
    // Start Spring Boot, discover components, and serve the MVC API.
    SpringApplication.run(DevPulseApplication.class, args);
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
