package com.devpulse;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Repository;

/**
 * Parameterized JDBC repository for account-adjacent relational tables (roles, settings,
 * revocable auth sessions, password reset tokens, and credential/ID helpers). Core user
 * entity CRUD stays on {@link UserRepository}.
 */
@Repository
public class AccountRepository {

  private final DatabaseConnection db;

  public AccountRepository(DatabaseConnection db) {
    this.db = db;
  }

  /** Always assigns the least-privilege USER role; admin grants remain DBA-only. */
  public void assignUserRole(UUID userId) {
    db.update("INSERT INTO user_roles(user_id,role) VALUES (?,'USER')", userId);
  }

  public List<String> findRolesByUserId(UUID userId) {
    return db.queryForList("SELECT role FROM user_roles WHERE user_id=?", String.class, userId);
  }

  public void createDefaultSettings(UUID userId) {
    db.update("INSERT INTO user_settings(user_id) VALUES (?)", userId);
  }

  public void createSettings(UUID userId, String discovery, String experience) {
    db.update(
        "INSERT INTO user_settings(user_id,discovery,experience) VALUES (?,?,?)",
        userId,
        discovery,
        experience);
  }

  public void createSession(UUID sessionId, UUID userId, Instant expiresAt) {
    db.update(
        "INSERT INTO auth_sessions(id,user_id,expires_at) VALUES (?,?,?)",
        sessionId,
        userId,
        Timestamp.from(expiresAt));
  }

  public boolean hasActiveSession(UUID sessionId, UUID userId) {
    Integer count = db.queryForObject(
        "SELECT count(*) FROM auth_sessions WHERE id=? AND user_id=? AND expires_at>now()",
        Integer.class,
        sessionId,
        userId);
    return count != null && count == 1;
  }

  public void deleteSession(UUID sessionId) {
    db.update("DELETE FROM auth_sessions WHERE id=?", sessionId);
  }

  public void deleteSessionsByUserId(UUID userId) {
    db.update("DELETE FROM auth_sessions WHERE user_id=?", userId);
  }

  public void deletePasswordResetTokensByUserId(UUID userId) {
    db.update("DELETE FROM password_reset_tokens WHERE user_id=?", userId);
  }

  public void insertPasswordResetToken(String tokenHash, UUID userId) {
    db.update(
        "INSERT INTO password_reset_tokens VALUES (?,?,now()+interval '20 minutes')",
        tokenHash,
        userId);
  }

  public Optional<UUID> consumePasswordResetToken(String tokenHash) {
    var ids = db.queryForList(
        "DELETE FROM password_reset_tokens WHERE token_hash=? AND expires_at>now() RETURNING user_id",
        UUID.class,
        tokenHash);
    return ids.isEmpty() ? Optional.empty() : Optional.of(ids.getFirst());
  }

  public void updatePasswordHash(UUID userId, String passwordHash) {
    db.update("UPDATE users SET password_hash=? WHERE id=?", passwordHash, userId);
  }

  public List<UUID> findAllUserIds() {
    return db.queryForList("SELECT id FROM users", UUID.class);
  }
}
