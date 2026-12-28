package com.devpulse;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Repository;

/**
 * Parameterized JDBC repository for persisted weekly digests and ordered digest item snapshots.
 */
@Repository
public class DigestRepository {

  private final DatabaseConnection db;

  public DigestRepository(DatabaseConnection db) {
    this.db = db;
  }

  public Optional<Map<String, Object>> findByUserAndWeek(UUID userId, LocalDate weekStart) {
    var rows = db.queryForList(
        "SELECT id,is_read FROM weekly_digests WHERE user_id=? AND week_start=?",
        userId,
        weekStart);
    return rows.isEmpty() ? Optional.empty() : Optional.of(rows.getFirst());
  }

  public void insertDigestIgnoreConflict(UUID id, UUID userId, LocalDate weekStart) {
    db.update(
        "INSERT INTO weekly_digests(id,user_id,week_start) VALUES (?,?,?) ON CONFLICT(user_id,week_start) DO NOTHING",
        id,
        userId,
        weekStart);
  }

  public UUID findIdByUserAndWeek(UUID userId, LocalDate weekStart) {
    return db.queryForObject(
        "SELECT id FROM weekly_digests WHERE user_id=? AND week_start=?",
        UUID.class,
        userId,
        weekStart);
  }

  public void insertDigestItemIgnoreConflict(UUID digestId, UUID contentId, int position) {
    db.update(
        "INSERT INTO digest_items VALUES (?,?,?) ON CONFLICT DO NOTHING",
        digestId,
        contentId,
        position);
  }

  public List<UUID> findContentIdsByDigestId(UUID digestId) {
    return db.queryForList(
        "SELECT content_id FROM digest_items WHERE digest_id=? ORDER BY position",
        UUID.class,
        digestId);
  }

  public boolean isRead(UUID digestId) {
    return Boolean.TRUE.equals(
        db.queryForObject("SELECT is_read FROM weekly_digests WHERE id=?", Boolean.class, digestId));
  }

  public int markRead(UUID userId, UUID digestId) {
    return db.update(
        "UPDATE weekly_digests SET is_read=true WHERE id=? AND user_id=?",
        digestId,
        userId);
  }
}
