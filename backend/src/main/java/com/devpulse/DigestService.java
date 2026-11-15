// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import java.time.* for use in this class.
import java.time.*;
// Import java.time.temporal.TemporalAdjusters for use in this class.
import java.time.temporal.TemporalAdjusters;
// Import java.util.* for use in this class.
import java.util.*;
// Import org.springframework.jdbc.core.JdbcTemplate for use in this class.
import org.springframework.jdbc.core.JdbcTemplate;
// Import org.springframework.scheduling.annotation.Scheduled for use in this class.
import org.springframework.scheduling.annotation.Scheduled;
// Import org.springframework.stereotype.Service for use in this class.
import org.springframework.stereotype.Service;
// Import org.springframework.transaction.annotation.Transactional for use in this class.
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates a deterministic weekly reading list, not AI-generated text. Monday in UTC
 * identifies the week; selected content IDs and positions are persisted and reused.
 * This service creates digests but does not send digest emails.
 */
// Register this class as a Spring-managed business service.
@Service
// Define DigestService and its dependencies and operations.
public class DigestService {

  // Keep this dependency or setting fixed for the lifetime of the service.
  private final ContentService content;
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final JdbcTemplate db;

  // Define this method and its inputs for the following operation.
  public DigestService(ContentService content, JdbcTemplate db) {
    // Store the injected content dependency or setting on this instance.
    this.content = content;
    // Store the injected db dependency or setting on this instance.
    this.db = db;
  // Close the preceding block or object.
  }

  // Find/create the user+UTC-Monday key; snapshot up to 30 relevant items from the last seven days.
  // Run the following operation in a database transaction; failures roll its writes back.
  @Transactional
  // Define this method and its inputs for the following operation.
  public Map<String, Object> weekly(UUID user) {
    // Evaluate this part of the surrounding expression using the values shown here.
    LocalDate week = LocalDate.now(ZoneOffset.UTC).with(
      // Evaluate this part of the surrounding expression using the values shown here.
      TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)
    // Close the preceding argument list.
    );
    // Calculate or store rows for the following steps.
    var rows = db.queryForList(
      // Read weekly digests using bound parameters rather than concatenating user input.
      "SELECT id,is_read FROM weekly_digests WHERE user_id=? AND week_start=?",
      // Pass user to the surrounding call or object.
      user,
      // Pass week to the surrounding call or object.
      week
    // Close the preceding argument list.
    );
    // Unique identifier used to address this record.
    UUID id;
    // Check whether the lookup found no matching record.
    if (rows.isEmpty()) {
      // Evaluate this part of the surrounding expression using the values shown here.
      id = UUID.randomUUID();
      // Evaluate this part of the surrounding expression using the values shown here.
      db.update(
        // Insert weekly digests using bound parameters rather than concatenating user input; duplicate-key handling makes this write safe to repeat.
        "INSERT INTO weekly_digests(id,user_id,week_start) VALUES (?,?,?) ON CONFLICT(user_id,week_start) DO NOTHING",
        // Pass id to the surrounding call or object.
        id,
        // Pass user to the surrounding call or object.
        user,
        // Pass week to the surrounding call or object.
        week
      // Close the preceding argument list.
      );
      // Evaluate this part of the surrounding expression using the values shown here.
      id = db.queryForObject(
        // Read weekly digests using bound parameters rather than concatenating user input.
        "SELECT id FROM weekly_digests WHERE user_id=? AND week_start=?",
        // Pass UUID.class to the surrounding call or object.
        UUID.class,
        // Pass user to the surrounding call or object.
        user,
        // Pass week to the surrounding call or object.
        week
      // Close the preceding argument list.
      );
      // Calculate or store pos for the following steps.
      int pos = 0;
      // Process each entry in the following bounded collection or loop.
      for (var item : content
        // Evaluate this part of the surrounding expression using the values shown here.
        .feed(
          // Pass user to the surrounding call or object.
          user,
          // Supply this literal value to the surrounding call or catalogue entry.
          "",
          // Pass null to the surrounding call or object.
          null,
          // Pass null to the surrounding call or object.
          null,
          // Pass false to the surrounding call or object.
          false,
          // Supply this literal value to the surrounding call or catalogue entry.
          "relevant",
          // Pass 0 to the surrounding call or object.
          0,
          // Pass 30 to the surrounding call or object.
          30,
          // Pass false to the surrounding call or object.
          false,
          // Pass false to the surrounding call or object.
          false,
          // Evaluate this part of the surrounding expression using the values shown here.
          Instant.now().minus(Duration.ofDays(7))
        // Close the preceding argument list.
        )
        // Evaluate this part of the surrounding expression using the values shown here.
        .items())
        // Evaluate this part of the surrounding expression using the values shown here.
        db.update(
          // Insert digest items using bound parameters rather than concatenating user input; duplicate-key handling makes this write safe to repeat.
          "INSERT INTO digest_items VALUES (?,?,?) ON CONFLICT DO NOTHING",
          // Pass id to the surrounding call or object.
          id,
          // Evaluate this part of the surrounding expression using the values shown here.
          item.id(),
          // Evaluate this part of the surrounding expression using the values shown here.
          pos++
        // Close the preceding argument list.
        );
    // Use this alternative when the previous condition does not hold.
    } else id = (UUID) rows.getFirst().get("id");
    // Calculate or store items for the following steps.
    var items = db
      // Apply queryForList to the preceding result to build the next value.
      .queryForList(
        // Read digest items using bound parameters rather than concatenating user input.
        "SELECT content_id FROM digest_items WHERE digest_id=? ORDER BY position",
        // Pass UUID.class to the surrounding call or object.
        UUID.class,
        // Pass id to the surrounding call or object.
        id
      // Close the preceding argument list.
      )
      // Apply stream to the preceding result to build the next value.
      .stream()
      // Apply map to the preceding result to build the next value.
      .map(article -> content.detail(user, article))
      // Apply toList to the preceding result to build the next value.
      .toList();
    // Calculate or store read for the following steps.
    boolean read = Boolean.TRUE.equals(
      // Read weekly digests using bound parameters rather than concatenating user input.
      db.queryForObject("SELECT is_read FROM weekly_digests WHERE id=?", Boolean.class, id)
    // Close the preceding argument list.
    );
    // Return the computed result to the caller.
    return Map.of("id", id, "weekStart", week, "isRead", read, "items", items);
  // Close the preceding block or object.
  }

  // The owner predicate prevents a user from marking somebody else's digest.
  // Define this method and its inputs for the following operation.
  public void read(UUID user, UUID id) {
    // Calculate or store changed for the following steps.
    int changed = db.update(
      // Supply this literal value to the surrounding call or catalogue entry.
      "UPDATE weekly_digests SET is_read=true WHERE id=? AND user_id=?",
      // Pass id to the surrounding call or object.
      id,
      // Pass user to the surrounding call or object.
      user
    // Close the preceding argument list.
    );
    // Check the following condition before continuing.
    if (changed == 0) throw new ApiError.Failure(
      // Pass org.springframework.http.HttpStatus.NOT_FOUND to the surrounding call or object.
      org.springframework.http.HttpStatus.NOT_FOUND,
      // Supply this literal value to the surrounding call or catalogue entry.
      "Digest not found."
    // Close the preceding argument list.
    );
  // Close the preceding block or object.
  }

  // Generate weekly lists at 07:00 UTC Monday; reading /weekly can also create a missing list.
  // Configure when Spring automatically runs the following job.
  @Scheduled(cron = "0 0 7 * * MON", zone = "UTC")
  // Define this method and its inputs for the following operation.
  public void scheduled() {
    // Read records.
    for (var user : db.queryForList("SELECT id FROM users", UUID.class)) weekly(user);
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
