package com.devpulse;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Repository;

/**
 * Domain repository facade for account-adjacent data (roles, settings, revocable auth
 * sessions, password reset tokens, and credential/ID helpers), backed entirely by
 * Spring Data JPA repositories. Core user entity CRUD stays on {@link UserRepository}.
 */
@Repository
public class AccountRepository {

  private final UserRepository users;
  private final UserRoleRepository userRoles;
  private final UserSettingsRepository userSettings;
  private final AuthSessionRepository sessions;
  private final PasswordResetTokenRepository resetTokens;

  public AccountRepository(
      UserRepository users,
      UserRoleRepository userRoles,
      UserSettingsRepository userSettings,
      AuthSessionRepository sessions,
      PasswordResetTokenRepository resetTokens) {
    this.users = users;
    this.userRoles = userRoles;
    this.userSettings = userSettings;
    this.sessions = sessions;
    this.resetTokens = resetTokens;
  }

  /** Always assigns the least-privilege USER role; admin grants remain DBA-only. */
  public void assignUserRole(UUID userId) {
    userRoles.assignUserRole(userId);
  }

  public List<String> findRolesByUserId(UUID userId) {
    return userRoles.findRolesByUserId(userId);
  }

  public void createDefaultSettings(UUID userId) {
    userSettings.save(new UserSettingsEntity(userId, "strict", "Intermediate"));
  }

  public void createSettings(UUID userId, String discovery, String experience) {
    userSettings.save(new UserSettingsEntity(userId, discovery, experience));
  }

  public void createSession(UUID sessionId, UUID userId, Instant expiresAt) {
    sessions.save(new AuthSessionEntity(sessionId, userId, expiresAt));
  }

  public boolean hasActiveSession(UUID sessionId, UUID userId) {
    return sessions.countActiveSession(sessionId, userId) == 1;
  }

  public void deleteSession(UUID sessionId) {
    sessions.deleteById(sessionId);
  }

  public void deleteSessionsByUserId(UUID userId) {
    sessions.deleteByUserId(userId);
  }

  public void deletePasswordResetTokensByUserId(UUID userId) {
    resetTokens.deleteByUserId(userId);
  }

  public void insertPasswordResetToken(String tokenHash, UUID userId) {
    resetTokens.insertToken(tokenHash, userId);
  }

  public Optional<UUID> consumePasswordResetToken(String tokenHash) {
    return resetTokens.consumeValidToken(tokenHash);
  }

  public void updatePasswordHash(UUID userId, String passwordHash) {
    users.updatePasswordHash(userId, passwordHash);
  }

  public List<UUID> findAllUserIds() {
    return users.findAllIds();
  }
}
