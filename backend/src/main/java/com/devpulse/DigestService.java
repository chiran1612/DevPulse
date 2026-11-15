package com.devpulse;

import java.time.*;
import java.time.temporal.TemporalAdjusters;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates a deterministic weekly reading list, not AI-generated text. Monday in UTC
 * identifies the week; selected content IDs and positions are persisted and reused.
 * This service creates digests but does not send digest emails.
 */
@Service
public class DigestService {

  private final ContentService content;
  private final JdbcTemplate db;

  public DigestService(ContentService content, JdbcTemplate db) {
    this.content = content;
    this.db = db;
  }

  // Find/create the user+UTC-Monday key; snapshot up to 30 relevant items from the last seven days.
  @Transactional
  public Map<String, Object> weekly(UUID user) {
    LocalDate week = LocalDate.now(ZoneOffset.UTC).with(
      TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)
    );
    var rows = db.queryForList(
      "SELECT id,is_read FROM weekly_digests WHERE user_id=? AND week_start=?",
      user,
      week
    );
    UUID id;
    if (rows.isEmpty()) {
      id = UUID.randomUUID();
      db.update(
        "INSERT INTO weekly_digests(id,user_id,week_start) VALUES (?,?,?) ON CONFLICT(user_id,week_start) DO NOTHING",
        id,
        user,
        week
      );
      id = db.queryForObject(
        "SELECT id FROM weekly_digests WHERE user_id=? AND week_start=?",
        UUID.class,
        user,
        week
      );
      int pos = 0;
      for (var item : content
        .feed(
          user,
          "",
          null,
          null,
          false,
          "relevant",
          0,
          30,
          false,
          false,
          Instant.now().minus(Duration.ofDays(7))
        )
        .items())
        db.update(
          "INSERT INTO digest_items VALUES (?,?,?) ON CONFLICT DO NOTHING",
          id,
          item.id(),
          pos++
        );
    } else id = (UUID) rows.getFirst().get("id");
    var items = db
      .queryForList(
        "SELECT content_id FROM digest_items WHERE digest_id=? ORDER BY position",
        UUID.class,
        id
      )
      .stream()
      .map(article -> content.detail(user, article))
      .toList();
    boolean read = Boolean.TRUE.equals(
      db.queryForObject("SELECT is_read FROM weekly_digests WHERE id=?", Boolean.class, id)
    );
    return Map.of("id", id, "weekStart", week, "isRead", read, "items", items);
  }

  // The owner predicate prevents a user from marking somebody else's digest.
  public void read(UUID user, UUID id) {
    int changed = db.update(
      "UPDATE weekly_digests SET is_read=true WHERE id=? AND user_id=?",
      id,
      user
    );
    if (changed == 0) throw new ApiError.Failure(
      org.springframework.http.HttpStatus.NOT_FOUND,
      "Digest not found."
    );
  }

  // Generate weekly lists at 07:00 UTC Monday; reading /weekly can also create a missing list.
  @Scheduled(cron = "0 0 7 * * MON", zone = "UTC")
  public void scheduled() {
    for (var user : db.queryForList("SELECT id FROM users", UUID.class)) weekly(user);
  }
}
