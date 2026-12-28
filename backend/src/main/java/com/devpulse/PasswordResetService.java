package com.devpulse;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Single-use password recovery backed by Spring Data JPA via AccountRepository and
 * UserRepository. Email receives a random raw token; PostgreSQL stores only its SHA-256
 * hash and expiry. Reset consumes the token, changes the BCrypt password hash, and revokes
 * existing sessions atomically. SMTP must be configured and enabled.
 */
@Service
public class PasswordResetService {

  private final AccountRepository accounts;
  private final UserRepository users;
  private final JavaMailSender mail;
  private final PasswordEncoder encoder;
  private final boolean enabled;
  private final String frontend;
  private final String from;

  public PasswordResetService(
      AccountRepository accounts,
      UserRepository users,
      JavaMailSender mail,
      PasswordEncoder encoder,
      @Value("${app.mail-enabled}") boolean enabled,
      @Value("${app.frontend-url}") String frontend,
      @Value("${app.mail-from}") String from) {
    this.accounts = accounts;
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
    if (!enabled) {
      throw new ApiError.Failure(
          HttpStatus.SERVICE_UNAVAILABLE,
          "Password-reset email delivery has not been configured.");
    }
    users.findByEmail(email.strip().toLowerCase(Locale.ROOT)).ifPresent(u -> {
      byte[] bytes = new byte[32];
      new SecureRandom().nextBytes(bytes);
      String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
      accounts.deletePasswordResetTokensByUserId(u.id);
      accounts.insertPasswordResetToken(hash(token), u.id);
      var msg = new SimpleMailMessage();
      msg.setFrom(from);
      msg.setTo(u.email);
      msg.setSubject("Reset your DevPulse password");
      msg.setText(frontend + "/reset-password?token=" + token);
      mail.send(msg);
    });
  }

  // DELETE ... RETURNING consumes a still-valid token once; the transaction also updates password and revokes sessions.
  @Transactional
  public void reset(String token, String password) {
    var userId = accounts.consumePasswordResetToken(hash(token));
    if (userId.isEmpty()) {
      throw new ApiError.Failure(HttpStatus.BAD_REQUEST, "Reset link is invalid or expired.");
    }
    accounts.updatePasswordHash(userId.get(), encoder.encode(password));
    accounts.deleteSessionsByUserId(userId.get());
  }

  static String hash(String value) {
    try {
      return HexFormat.of().formatHex(
          MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
    } catch (Exception e) {
      throw new IllegalStateException(e);
    }
  }
}
