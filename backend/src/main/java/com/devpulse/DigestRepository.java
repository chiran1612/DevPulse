package com.devpulse;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Repository;

/**
 * Domain repository facade for persisted weekly digests and ordered digest item snapshots,
 * backed entirely by Spring Data JPA repositories.
 */
@Repository
public class DigestRepository {

  private final WeeklyDigestRepository digests;
  private final DigestItemRepository digestItems;

  public DigestRepository(WeeklyDigestRepository digests, DigestItemRepository digestItems) {
    this.digests = digests;
    this.digestItems = digestItems;
  }

  public Optional<WeeklyDigestEntity> findByUserAndWeek(UUID userId, LocalDate weekStart) {
    return digests.findByUserIdAndWeekStart(userId, weekStart);
  }

  public void insertDigestIgnoreConflict(UUID id, UUID userId, LocalDate weekStart) {
    digests.insertIgnoreConflict(id, userId, weekStart);
  }

  public UUID findIdByUserAndWeek(UUID userId, LocalDate weekStart) {
    return digests.findByUserIdAndWeekStart(userId, weekStart).orElseThrow().id;
  }

  public void insertDigestItemIgnoreConflict(UUID digestId, UUID contentId, int position) {
    digestItems.insertIgnoreConflict(digestId, contentId, position);
  }

  public List<UUID> findContentIdsByDigestId(UUID digestId) {
    return digestItems.findContentIdsByDigestId(digestId);
  }

  public boolean isRead(UUID digestId) {
    return digests.findById(digestId).orElseThrow().isRead;
  }

  public int markRead(UUID userId, UUID digestId) {
    return digests.markRead(userId, digestId);
  }
}
