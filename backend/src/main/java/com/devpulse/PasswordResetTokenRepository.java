package com.devpulse;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface PasswordResetTokenRepository
    extends JpaRepository<PasswordResetTokenEntity, String> {

  @Transactional
  @Modifying
  @Query("DELETE FROM PasswordResetTokenEntity t WHERE t.userId = :userId")
  void deleteByUserId(@Param("userId") UUID userId);

  @Transactional
  @Modifying
  @Query(
      value = "INSERT INTO password_reset_tokens(token_hash, user_id, expires_at) VALUES (:tokenHash, :userId, now() + interval '20 minutes')",
      nativeQuery = true)
  void insertToken(@Param("tokenHash") String tokenHash, @Param("userId") UUID userId);

  // Do not annotate with @Modifying because PostgreSQL RETURNING returns a result row.
  @Query(
      value = "DELETE FROM password_reset_tokens WHERE token_hash = :tokenHash AND expires_at > now() RETURNING user_id",
      nativeQuery = true)
  Optional<UUID> consumeValidToken(@Param("tokenHash") String tokenHash);
}
