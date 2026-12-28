package com.devpulse;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface AuthSessionRepository extends JpaRepository<AuthSessionEntity, UUID> {

  @Query(
      value = "SELECT count(*) FROM auth_sessions WHERE id = :sessionId AND user_id = :userId AND expires_at > now()",
      nativeQuery = true)
  int countActiveSession(@Param("sessionId") UUID sessionId, @Param("userId") UUID userId);

  @Transactional
  @Modifying
  @Query("DELETE FROM AuthSessionEntity s WHERE s.userId = :userId")
  void deleteByUserId(@Param("userId") UUID userId);
}
