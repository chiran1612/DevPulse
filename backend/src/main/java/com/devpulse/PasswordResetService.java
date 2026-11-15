// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import java.nio.charset.StandardCharsets for use in this class.
import java.nio.charset.StandardCharsets;
// Import java.security.* for use in this class.
import java.security.*;
// Import java.util.* for use in this class.
import java.util.*;
// Import org.springframework.beans.factory.annotation.Value for use in this class.
import org.springframework.beans.factory.annotation.Value;
// Import org.springframework.http.HttpStatus for use in this class.
import org.springframework.http.HttpStatus;
// Import org.springframework.jdbc.core.JdbcTemplate for use in this class.
import org.springframework.jdbc.core.JdbcTemplate;
// Import org.springframework.mail.SimpleMailMessage for use in this class.
import org.springframework.mail.SimpleMailMessage;
// Import org.springframework.mail.javamail.JavaMailSender for use in this class.
import org.springframework.mail.javamail.JavaMailSender;
// Import org.springframework.security.crypto.password.PasswordEncoder for use in this class.
import org.springframework.security.crypto.password.PasswordEncoder;
// Import org.springframework.stereotype.Service for use in this class.
import org.springframework.stereotype.Service;
// Import org.springframework.transaction.annotation.Transactional for use in this class.
import org.springframework.transaction.annotation.Transactional;

/**
 * Single-use password recovery. Email receives a random raw token; PostgreSQL stores
 * only its SHA-256 hash and expiry. Reset consumes the token, changes the BCrypt password
 * hash, and revokes existing sessions atomically. SMTP must be configured and enabled.
 */
// Register this class as a Spring-managed business service.
@Service
// Define PasswordResetService and its dependencies and operations.
public class PasswordResetService {

  // Keep this dependency or setting fixed for the lifetime of the service.
  private final JdbcTemplate db;
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final UserRepository users;
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final JavaMailSender mail;
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final PasswordEncoder encoder;
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final boolean enabled;
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final String frontend, from;

  // Define this method and its inputs for the following operation.
  public PasswordResetService(
    // Evaluate this part of the surrounding expression using the values shown here.
    JdbcTemplate db,
    // Evaluate this part of the surrounding expression using the values shown here.
    UserRepository users,
    // Evaluate this part of the surrounding expression using the values shown here.
    JavaMailSender mail,
    // Evaluate this part of the surrounding expression using the values shown here.
    PasswordEncoder encoder,
    // Inject the deployment setting shown below, instead of hardcoding its value.
    @Value("${app.mail-enabled}") boolean enabled,
    // Inject the deployment setting shown below, instead of hardcoding its value.
    @Value("${app.frontend-url}") String frontend,
    // Inject the deployment setting shown below, instead of hardcoding its value.
    @Value("${app.mail-from}") String from
  // Evaluate this part of the surrounding expression using the values shown here.
  ) {
    // Store the injected db dependency or setting on this instance.
    this.db = db;
    // Store the injected users dependency or setting on this instance.
    this.users = users;
    // Store the injected mail dependency or setting on this instance.
    this.mail = mail;
    // Store the injected encoder dependency or setting on this instance.
    this.encoder = encoder;
    // Store the injected enabled dependency or setting on this instance.
    this.enabled = enabled;
    // Store the injected frontend dependency or setting on this instance.
    this.frontend = frontend;
    // Store the injected from dependency or setting on this instance.
    this.from = from;
  // Close the preceding block or object.
  }

  // Fail honestly when mail is disabled; for existing users replace old tokens and send the raw link.
  // Run the following operation in a database transaction; failures roll its writes back.
  @Transactional
  // Define this method and its inputs for the following operation.
  public void request(String email) {
    // Check whether the scheduled operation is enabled.
    if (!enabled) throw new ApiError.Failure(
      // Pass HttpStatus.SERVICE_UNAVAILABLE to the surrounding call or object.
      HttpStatus.SERVICE_UNAVAILABLE,
      // Supply this literal value to the surrounding call or catalogue entry.
      "Password-reset email delivery has not been configured."
    // Close the preceding argument list.
    );
    // Evaluate this part of the surrounding expression using the values shown here.
    users.findByEmail(email.strip().toLowerCase(Locale.ROOT)).ifPresent(u -> {
      // Evaluate this part of the surrounding expression using the values shown here.
      byte[] bytes = new byte[32];
      // Evaluate this part of the surrounding expression using the values shown here.
      new SecureRandom().nextBytes(bytes);
      // Calculate or store token for the following steps.
      String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
      // Delete password reset tokens using bound parameters rather than concatenating user input.
      db.update("DELETE FROM password_reset_tokens WHERE user_id=?", u.id);
      // Evaluate this part of the surrounding expression using the values shown here.
      db.update(
        // Insert password reset tokens using bound parameters rather than concatenating user input.
        "INSERT INTO password_reset_tokens VALUES (?,?,now()+interval '20 minutes')",
        // Evaluate this part of the surrounding expression using the values shown here.
        hash(token),
        // Pass u.id to the surrounding call or object.
        u.id
      // Close the preceding argument list.
      );
      // Calculate or store msg for the following steps.
      var msg = new SimpleMailMessage();
      // Update from so React refreshes the affected view.
      msg.setFrom(from);
      // Update to so React refreshes the affected view.
      msg.setTo(u.email);
      // Update subject so React refreshes the affected view.
      msg.setSubject("Reset your DevPulse password");
      // Update text so React refreshes the affected view.
      msg.setText(frontend + "/reset-password?token=" + token);
      // Evaluate this part of the surrounding expression using the values shown here.
      mail.send(msg);
    // Close the preceding block or object.
    });
  // Close the preceding block or object.
  }

  // DELETE ... RETURNING consumes a still-valid token once; the transaction also changes the hash and revokes sessions.
  // Run the following operation in a database transaction; failures roll its writes back.
  @Transactional
  // Define this method and its inputs for the following operation.
  public void reset(String token, String password) {
    // Calculate or store ids for the following steps.
    var ids = db.queryForList(
      // Delete password reset tokens using bound parameters rather than concatenating user input.
      "DELETE FROM password_reset_tokens WHERE token_hash=? AND expires_at>now() RETURNING user_id",
      // Pass UUID.class to the surrounding call or object.
      UUID.class,
      // Evaluate this part of the surrounding expression using the values shown here.
      hash(token)
    // Close the preceding argument list.
    );
    // Check the following condition before continuing.
    if (ids.isEmpty()) throw new ApiError.Failure(
      // Pass HttpStatus.BAD_REQUEST to the surrounding call or object.
      HttpStatus.BAD_REQUEST,
      // Supply this literal value to the surrounding call or catalogue entry.
      "Reset link is invalid or expired."
    // Close the preceding argument list.
    );
    // Evaluate this part of the surrounding expression using the values shown here.
    db.update(
      // Supply this literal value to the surrounding call or catalogue entry.
      "UPDATE users SET password_hash=? WHERE id=?",
      // Evaluate this part of the surrounding expression using the values shown here.
      encoder.encode(password),
      // Evaluate this part of the surrounding expression using the values shown here.
      ids.getFirst()
    // Close the preceding argument list.
    );
    // Delete auth sessions using bound parameters rather than concatenating user input.
    db.update("DELETE FROM auth_sessions WHERE user_id=?", ids.getFirst());
  // Close the preceding block or object.
  }

  // Evaluate this part of the surrounding expression using the values shown here.
  static String hash(String value) {
    // Start work whose failures are handled by the following catch block.
    try {
      // Return the computed result to the caller.
      return HexFormat.of().formatHex(
        // Evaluate this part of the surrounding expression using the values shown here.
        MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8))
      // Close the preceding argument list.
      );
    // Handle a failure from the preceding operation without pretending it succeeded.
    } catch (Exception e) {
      // Stop this operation with the specified validation or service error.
      throw new IllegalStateException(e);
    // Close the preceding block or object.
    }
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
