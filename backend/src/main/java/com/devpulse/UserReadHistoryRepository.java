package com.devpulse;

import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface UserReadHistoryRepository
    extends JpaRepository<UserReadHistoryEntity, UserContentId> {

  @Transactional
  @Modifying
  @Query(
      value = """
          INSERT INTO user_read_history(user_id, content_id)
          VALUES (:userId, :contentId)
          ON CONFLICT(user_id, content_id) DO UPDATE SET viewed_at = now()
          """,
      nativeQuery = true)
  void recordView(@Param("userId") UUID userId, @Param("contentId") UUID contentId);

  @Query("SELECT h.id.contentId FROM UserReadHistoryEntity h WHERE h.id.userId = :userId ORDER BY h.viewedAt DESC")
  List<UUID> findRecentContentIdsByUserId(@Param("userId") UUID userId, Pageable pageable);
}
