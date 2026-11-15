// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import java.util.* for use in this class.
import java.util.*;
// Import org.springframework.http.HttpStatus for use in this class.
import org.springframework.http.HttpStatus;
// Import org.springframework.jdbc.core.JdbcTemplate for use in this class.
import org.springframework.jdbc.core.JdbcTemplate;
// Import org.springframework.security.crypto.password.PasswordEncoder for use in this class.
import org.springframework.security.crypto.password.PasswordEncoder;
// Import org.springframework.stereotype.Service for use in this class.
import org.springframework.stereotype.Service;
// Import org.springframework.transaction.annotation.Transactional for use in this class.
import org.springframework.transaction.annotation.Transactional;

/**
 * Account rules and persistence. Controllers receive safe account data, never password hashes.
 * Registration creates the user, USER role, and default settings as one transaction;
 * there is deliberately no client-controlled administrator role assignment.
 */
// Register this class as a Spring-managed business service.
@Service
// Define AuthService and its dependencies and operations.
public class AuthService {

  // Keep this dependency or setting fixed for the lifetime of the service.
  private final UserRepository users;
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final PasswordEncoder encoder;
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final JdbcTemplate db;

  // Define this method and its inputs for the following operation.
  public AuthService(UserRepository users, PasswordEncoder encoder, JdbcTemplate db) {
    // Store the injected users dependency or setting on this instance.
    this.users = users;
    // Store the injected encoder dependency or setting on this instance.
    this.encoder = encoder;
    // Store the injected db dependency or setting on this instance.
    this.db = db;
  // Close the preceding block or object.
  }

  // Normalize once; BCrypt stores a one-way hash. All three inserts succeed or roll back together.
  // Run the following operation in a database transaction; failures roll its writes back.
  @Transactional
  // Define this method and its inputs for the following operation.
  public UUID register(String email, String password) {
    // Evaluate this part of the surrounding expression using the values shown here.
    email = email.strip().toLowerCase(Locale.ROOT);
    // Check the following condition before continuing.
    if (users.findByEmail(email).isPresent()) throw new ApiError.Failure(
      // Pass HttpStatus.CONFLICT to the surrounding call or object.
      HttpStatus.CONFLICT,
      // Supply this literal value to the surrounding call or catalogue entry.
      "Email is already registered."
    // Close the preceding argument list.
    );
    // Calculate or store u for the following steps.
    var u = users.saveAndFlush(new UserEntity(email, encoder.encode(password)));
    // Insert user roles using bound parameters rather than concatenating user input.
    db.update("INSERT INTO user_roles(user_id,role) VALUES (?,'USER')", u.id);
    // Insert user settings using bound parameters rather than concatenating user input.
    db.update("INSERT INTO user_settings(user_id) VALUES (?)", u.id);
    // Return the computed result to the caller.
    return u.id;
  // Close the preceding block or object.
  }

  // Use the same generic error for missing users and wrong passwords to avoid account disclosure.
  // Define this method and its inputs for the following operation.
  public UUID login(String email, String password) {
    // Calculate or store u for the following steps.
    var u = users.findByEmail(email.strip().toLowerCase(Locale.ROOT));
    // Check the password condition.
    if (u.isEmpty() || !encoder.matches(password, u.get().passwordHash)) throw new ApiError.Failure(
      // Pass HttpStatus.UNAUTHORIZED to the surrounding call or object.
      HttpStatus.UNAUTHORIZED,
      // Supply this literal value to the surrounding call or catalogue entry.
      "Invalid email or password."
    // Close the preceding argument list.
    );
    // Return the computed result to the caller.
    return u.get().id;
  // Close the preceding block or object.
  }

  // Define this method and its inputs for the following operation.
  public Map<String, Object> me(UUID id) {
    // Calculate or store u for the following steps.
    var u = users
      // Evaluate this part of the surrounding expression using the values shown here.
      .findById(id)
      // Evaluate this part of the surrounding expression using the values shown here.
      .orElseThrow(() -> new ApiError.Failure(HttpStatus.UNAUTHORIZED, "Invalid session."));
    // Return the computed result to the caller.
    return Map.of(
      // Supply this literal value to the surrounding call or catalogue entry.
      "id",
      // Pass id to the surrounding call or object.
      id,
      // Supply this literal value to the surrounding call or catalogue entry.
      "email",
      // Pass u.email to the surrounding call or object.
      u.email,
      // Supply this literal value to the surrounding call or catalogue entry.
      "roles",
      // Read user roles using bound parameters rather than concatenating user input.
      db.queryForList("SELECT role FROM user_roles WHERE user_id=?", String.class, id)
    // Close the preceding argument list.
    );
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
