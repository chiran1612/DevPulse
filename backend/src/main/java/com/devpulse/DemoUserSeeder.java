package com.devpulse;

import java.util.List;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates one clearly identified local demo account when app.demo-user.enabled is true.
 * The flag defaults to false; only application-local.yml enables it for local development.
 * Startup looks up the normalized email first, so restarts never duplicate the account,
 * and the public password is hashed with the same BCrypt encoder as normal registration.
 */
@Component
public class DemoUserSeeder implements ApplicationRunner {

  // The demo identity is public by design and must never be used outside local development.
  private static final String DEMO_EMAIL = "demo@devpulse.local";
  // Keep the raw password in one place; only its BCrypt hash is persisted and nothing logs it.
  private static final String DEMO_PASSWORD = "DevPulseDemo123!";
  private static final Logger log = LoggerFactory.getLogger(DemoUserSeeder.class);

  private final UserRepository users;
  private final AccountRepository accounts;
  private final PreferenceRepository preferences;
  private final PasswordEncoder encoder;
  private final boolean enabled;

  public DemoUserSeeder(
      UserRepository users,
      AccountRepository accounts,
      PreferenceRepository preferences,
      PasswordEncoder encoder,
      @Value("${app.demo-user.enabled:false}") boolean enabled) {
    this.users = users;
    this.accounts = accounts;
    this.preferences = preferences;
    this.encoder = encoder;
    this.enabled = enabled;
  }

  // Run once after the application context is ready; the transaction keeps all inserts atomic.
  @Transactional
  @Override
  public void run(ApplicationArguments args) {
    if (!enabled) {
      return;
    }
    String email = DEMO_EMAIL.strip().toLowerCase(Locale.ROOT);
    if (users.findByEmail(email).isPresent()) {
      return;
    }

    var user = users.saveAndFlush(new UserEntity(email, encoder.encode(DEMO_PASSWORD)));
    accounts.assignUserRole(user.id);
    accounts.createSettings(user.id, "related", "Intermediate");
    preferences.seedDefaultPreferences(user.id, List.of("Java", "Spring Boot", "React"), "Spring Boot");
    // This is the only line the seeder logs, and it never includes the password.
    log.info("Local demo account ready: {}", email);
  }
}
