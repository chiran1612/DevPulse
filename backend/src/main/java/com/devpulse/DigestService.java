package com.devpulse;

import java.time.DayOfWeek;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.TemporalAdjusters;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates a deterministic weekly reading list, not AI-generated text. Monday in UTC
 * identifies the week; selected content IDs and positions are persisted and reused
 * through DigestRepository. This service creates digests but does not send digest emails.
 */
@Service
public class DigestService {

  private final ContentService content;
  private final DigestRepository digests;
  private final AccountRepository accounts;

  public DigestService(
      ContentService content,
      DigestRepository digests,
      AccountRepository accounts) {
    this.content = content;
    this.digests = digests;
    this.accounts = accounts;
  }

  // Find/create the user+UTC-Monday key; snapshot up to 30 relevant items from the last seven days.
  @Transactional
  public Map<String, Object> weekly(UUID user) {
    LocalDate week = LocalDate.now(ZoneOffset.UTC)
        .with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    var existing = digests.findByUserAndWeek(user, week);
    UUID id;
    if (existing.isEmpty()) {
      digests.insertDigestIgnoreConflict(UUID.randomUUID(), user, week);
      id = digests.findIdByUserAndWeek(user, week);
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
              Instant.now().minus(Duration.ofDays(7)))
          .items()) {
        digests.insertDigestItemIgnoreConflict(id, item.id(), pos++);
      }
    } else {
      id = (UUID) existing.get().get("id");
    }
    var items = digests.findContentIdsByDigestId(id)
        .stream()
        .map(article -> content.detail(user, article))
        .toList();
    boolean read = digests.isRead(id);
    return Map.of("id", id, "weekStart", week, "isRead", read, "items", items);
  }

  // The owner predicate prevents a user from marking somebody else's digest.
  public void read(UUID user, UUID id) {
    if (digests.markRead(user, id) == 0) {
      throw new ApiError.Failure(HttpStatus.NOT_FOUND, "Digest not found.");
    }
  }

  // Generate weekly lists at 07:00 UTC Monday; reading /weekly can also create a missing list.
  @Scheduled(cron = "0 0 7 * * MON", zone = "UTC")
  public void scheduled() {
    for (var user : accounts.findAllUserIds()) {
      weekly(user);
    }
  }
}
