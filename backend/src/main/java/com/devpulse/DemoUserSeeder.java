// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import java.util.Locale for use in this class.
import java.util.Locale;
// Import java.util.UUID for use in this class.
import java.util.UUID;
// Import org.slf4j.Logger for use in this class.
import org.slf4j.Logger;
// Import org.slf4j.LoggerFactory for use in this class.
import org.slf4j.LoggerFactory;
// Import org.springframework.beans.factory.annotation.Value for use in this class.
import org.springframework.beans.factory.annotation.Value;
// Import org.springframework.boot.ApplicationArguments for use in this class.
import org.springframework.boot.ApplicationArguments;
// Import org.springframework.boot.ApplicationRunner for use in this class.
import org.springframework.boot.ApplicationRunner;
// Import org.springframework.jdbc.core.JdbcTemplate for use in this class.
import org.springframework.jdbc.core.JdbcTemplate;
// Import org.springframework.security.crypto.password.PasswordEncoder for use in this class.
import org.springframework.security.crypto.password.PasswordEncoder;
// Import org.springframework.stereotype.Component for use in this class.
import org.springframework.stereotype.Component;
// Import org.springframework.transaction.annotation.Transactional for use in this class.
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates one clearly identified local demo account when app.demo-user.enabled is true.
 * The flag defaults to false; only application-local.yml enables it for local development.
 * Startup looks up the normalized email first, so restarts never duplicate the account,
 * and the public password is hashed with the same BCrypt encoder as normal registration.
 */
// Register this class as a Spring-managed startup component.
@Component
// Define DemoUserSeeder and its dependencies and operations.
public class DemoUserSeeder implements ApplicationRunner {

  // The demo identity is public by design and must never be used outside local development.
  private static final String DEMO_EMAIL = "demo@devpulse.local";
  // Keep the raw password in one place; only its BCrypt hash is persisted and nothing logs it.
  private static final String DEMO_PASSWORD = "DevPulseDemo123!";
  // Report a single startup line after the account is created.
  private static final Logger log = LoggerFactory.getLogger(DemoUserSeeder.class);

  // Keep this dependency or setting fixed for the lifetime of the seeder.
  private final JdbcTemplate db;
  // Use the existing strength-12 BCrypt bean from SecurityConfig.
  private final PasswordEncoder encoder;
  // The profile-specific flag decides whether startup may create the account.
  private final boolean enabled;

  // Define this method and its inputs for the following operation.
  public DemoUserSeeder(
    // Continue the surrounding expression with `JdbcTemplate db,`.
    JdbcTemplate db,
    // Continue the surrounding expression with `PasswordEncoder encoder,`.
    PasswordEncoder encoder,
    // Inject the deployment setting shown below, instead of hardcoding its value.
    @Value("${app.demo-user.enabled:false}") boolean enabled
  // Continue the surrounding expression with `) {`.
  ) {
    // Store the injected db dependency or setting on this instance.
    this.db = db;
    // Store the injected encoder dependency or setting on this instance.
    this.encoder = encoder;
    // Store the injected enabled dependency or setting on this instance.
    this.enabled = enabled;
  // Close the preceding block or object.
  }

  // Run once after the application context is ready; the transaction keeps all inserts atomic.
  // Run the following operation in a database transaction; failures roll its writes back.
  @Transactional
  // Define this method and its inputs for the following operation.
  @Override
  public void run(ApplicationArguments args) {
    // Do nothing unless the local profile explicitly enabled the demo account.
    if (!enabled) return;
    // Normalize once, matching AuthService so login finds the same row.
    String email = DEMO_EMAIL.strip().toLowerCase(Locale.ROOT);
    // Look up the account before writing; an existing row means this is not a fresh database.
    var existing = db.queryForList("SELECT id FROM users WHERE email=?", UUID.class, email);
    // A restart with an existing account leaves users, roles, settings, and preferences untouched.
    if (!existing.isEmpty()) return;

    // Generate the identifier up front so the related rows share one owner.
    UUID id = UUID.randomUUID();
    // Store only the one-way BCrypt hash produced by the shared encoder.
    db.update(
      // Insert users using bound parameters rather than concatenating user input.
      "INSERT INTO users(id,email,password_hash) VALUES (?,?,?)",
      // Pass id to the surrounding call or object.
      id,
      // Pass email to the surrounding call or object.
      email,
      // Never persist the raw demo password.
      encoder.encode(DEMO_PASSWORD)
    // Close the preceding argument list.
    );
    // Create only the USER role; the demo account is never an administrator.
    db.update("INSERT INTO user_roles(user_id,role) VALUES (?,'USER')", id);
    // Seed the requested discovery mode and experience level.
    db.update(
      // Insert user settings using bound parameters rather than concatenating user input.
      "INSERT INTO user_settings(user_id,discovery,experience) VALUES (?,?,?)",
      // Pass id to the surrounding call or object.
      id,
      // Supply this literal value to the surrounding call or catalogue entry.
      "related",
      // Supply this literal value to the surrounding call or catalogue entry.
      "Intermediate"
    // Close the preceding argument list.
    );
    // Spring Boot is the priority; Java and React remain selected but unpaused and normal.
    db.update(
      // Insert user technology preferences using bound parameters rather than concatenating user input.
      "INSERT INTO user_technology_preferences(user_id,technology_id,priority) " +
      // Look up technologies using bound parameters rather than concatenating user input.
      "SELECT ?,id,name='Spring Boot' FROM technologies WHERE name IN ('Java','Spring Boot','React')",
      // Pass id to the surrounding call or object.
      id
    // Close the preceding argument list.
    );
    // This is the only line the seeder logs, and it never includes the password.
    log.info("Local demo account ready: {}", email);
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
