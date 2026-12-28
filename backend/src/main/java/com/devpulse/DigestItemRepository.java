package com.devpulse;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface DigestItemRepository extends JpaRepository<DigestItemEntity, DigestItemEntity.Id> {

  @Transactional
  @Modifying
  @Query(
      value = "INSERT INTO digest_items(digest_id, content_id, position) VALUES (:digestId, :contentId, :position) ON CONFLICT DO NOTHING",
      nativeQuery = true)
  void insertIgnoreConflict(
      @Param("digestId") UUID digestId,
      @Param("contentId") UUID contentId,
      @Param("position") int position);

  @Query("SELECT d.id.contentId FROM DigestItemEntity d WHERE d.id.digestId = :digestId ORDER BY d.position ASC")
  List<UUID> findContentIdsByDigestId(@Param("digestId") UUID digestId);
}
