package com.devpulse;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface UserSavedContentRepository
    extends JpaRepository<UserSavedContentEntity, UserContentId> {

  @Transactional
  @Modifying
  @Query(
      value = "INSERT INTO user_saved_content(user_id, content_id) VALUES (:userId, :contentId) ON CONFLICT DO NOTHING",
      nativeQuery = true)
  void insertIgnoreConflict(@Param("userId") UUID userId, @Param("contentId") UUID contentId);

  @Transactional
  @Modifying
  @Query("DELETE FROM UserSavedContentEntity s WHERE s.id.userId = :userId AND s.id.contentId = :contentId")
  void deleteByUserAndContent(@Param("userId") UUID userId, @Param("contentId") UUID contentId);

  @Query("SELECT s.id.contentId FROM UserSavedContentEntity s WHERE s.id.userId = :userId ORDER BY s.createdAt DESC")
  List<UUID> findContentIdsByUserId(@Param("userId") UUID userId);
}
