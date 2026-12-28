package com.devpulse;

import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Account rules and orchestration backed by Spring Data JPA via UserRepository and
 * AccountRepository. Registration creates the user, USER role, and default settings as
 * one transaction; there is deliberately no client-controlled administrator role assignment.
 */
@Service
public class AuthService {

  private final UserRepository users;
  private final AccountRepository accounts;
  private final PasswordEncoder encoder;

  public AuthService(UserRepository users, AccountRepository accounts, PasswordEncoder encoder) {
    this.users = users;
    this.accounts = accounts;
    this.encoder = encoder;
  }

  // Normalize once; BCrypt stores a one-way hash. All three inserts succeed or roll back together.
  @Transactional
  public UUID register(String email, String password) {
    email = email.strip().toLowerCase(Locale.ROOT);
    if (users.findByEmail(email).isPresent()) {
      throw new ApiError.Failure(HttpStatus.CONFLICT, "Email is already registered.");
    }
    var u = users.saveAndFlush(new UserEntity(email, encoder.encode(password)));
    accounts.assignUserRole(u.id);
    accounts.createDefaultSettings(u.id);
    return u.id;
  }

  // Use the same generic error for missing users and wrong passwords to avoid account disclosure.
  public UUID login(String email, String password) {
    var u = users.findByEmail(email.strip().toLowerCase(Locale.ROOT));
    if (u.isEmpty() || !encoder.matches(password, u.get().passwordHash)) {
      throw new ApiError.Failure(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
    }
    return u.get().id;
  }

  public Map<String, Object> me(UUID id) {
    var u = users
        .findById(id)
        .orElseThrow(() -> new ApiError.Failure(HttpStatus.UNAUTHORIZED, "Invalid session."));
    return Map.of(
        "id", id,
        "email", u.email,
        "roles", accounts.findRolesByUserId(id));
  }
}
