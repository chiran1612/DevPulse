package com.devpulse;

import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Single-use password recovery. Email receives a random raw token; PostgreSQL stores
 * only its SHA-256 hash and expiry. Reset consumes the token, changes the BCrypt password
 * hash, and revokes existing sessions atomically. SMTP must be configured and enabled.
 */
@Service
public class PasswordResetService {

  private final JdbcTemplate db;
  private final UserRepository users;
  private final JavaMailSender mail;
  private final PasswordEncoder encoder;
  private final boolean enabled;
  private final String frontend, from;

  public PasswordResetService(
    JdbcTemplate db,
    UserRepository users,
    JavaMailSender mail,
    PasswordEncoder encoder,
    @Value("${app.mail-enabled}") boolean enabled,
    @Value("${app.frontend-url}") String frontend,
    @Value("${app.mail-from}") String from
  ) {
    this.db = db;
    this.users = users;
    this.mail = mail;
    this.encoder = encoder;
    this.enabled = enabled;
    this.frontend = frontend;
    this.from = from;
  }

  // Fail honestly when mail is disabled; for existing users replace old tokens and send the raw link.
  @Transactional
  public void request(String email) {
    if (!enabled) throw new ApiError.Failure(
      HttpStatus.SERVICE_UNAVAILABLE,
      "Password-reset email delivery has not been configured."
    );
    users.findByEmail(email.strip().toLowerCase(Locale.ROOT)).ifPresent(u -> {
      byte[] bytes = new byte[32];
      new SecureRandom().nextBytes(bytes);
      String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
      db.update("DELETE FROM password_reset_tokens WHERE user_id=?", u.id);
      db.update(
        "INSERT INTO password_reset_tokens VALUES (?,?,now()+interval '20 minutes')",
        hash(token),
        u.id
      );
      var msg = new SimpleMailMessage();
      msg.setFrom(from);
      msg.setTo(u.email);
      msg.setSubject("Reset your DevPulse password");
      msg.setText(frontend + "/reset-password?token=" + token);
      mail.send(msg);
    });
  }

  // DELETE ... RETURNING consumes a still-valid token once; the transaction also changes the hash and revokes sessions.
  @Transactional
  public void reset(String token, String password) {
    var ids = db.queryForList(
      "DELETE FROM password_reset_tokens WHERE token_hash=? AND expires_at>now() RETURNING user_id",
      UUID.class,
      hash(token)
    );
    if (ids.isEmpty()) throw new ApiError.Failure(
      HttpStatus.BAD_REQUEST,
      "Reset link is invalid or expired."
    );
    db.update(
      "UPDATE users SET password_hash=? WHERE id=?",
      encoder.encode(password),
      ids.getFirst()
    );
    db.update("DELETE FROM auth_sessions WHERE user_id=?", ids.getFirst());
  }

  static String hash(String value) {
    try {
      return HexFormat.of().formatHex(
        MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8))
      );
    } catch (Exception e) {
      throw new IllegalStateException(e);
    }
  }
}
