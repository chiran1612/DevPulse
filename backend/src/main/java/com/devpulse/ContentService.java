// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import java.time.* for use in this class.
import java.time.*;
// Import java.util.* for use in this class.
import java.util.*;
// Import org.springframework.http.HttpStatus for use in this class.
import org.springframework.http.HttpStatus;
// Import org.springframework.jdbc.core.* for use in this class.
import org.springframework.jdbc.core.*;
// Import org.springframework.stereotype.Service for use in this class.
import org.springframework.stereotype.Service;
// Import org.springframework.transaction.annotation.Transactional for use in this class.
import org.springframework.transaction.annotation.Transactional;

/**
 * Builds API DTOs and personalized lists from stored real content. SQL filters narrow
 * the candidate window before Java scoring, sorting, and pagination. Bookmark/history
 * associations are always scoped by the authenticated user UUID.
 */
// Register this class as a Spring-managed business service.
@Service
// Define ContentService and its dependencies and operations.
public class ContentService {

  // API response shape, separate from entities; demo is false for imported real content.
  // Define an immutable Item value that carries data between layers.
  public record Item(
    // Unique identifier used to address this record.
    UUID id,
    // Human-readable title shown in the reading list.
    String title,
    // Short source description shown beneath the title.
    String description,
    // Name of the original content provider.
    String source,
    // Original source address, not a DevPulse-generated article.
    String url,
    // Publication time supplied by the original source.
    Instant publishedAt,
    // Technology names used for matching and display.
    List<String> tags,
    // Content type used by the feed filters.
    String category,
    // Whether the source item deserves priority attention.
    boolean important,
    // Explicitly marks illustrative content so it is not mistaken for live news.
    boolean demo,
    // Calculate or store relevance for the following steps.
    double relevance,
    // Explanation of the personalization match.
    String why,
    // Evaluate this part of the surrounding expression using the values shown here.
    Map<String, Object> repository,
    // Evaluate this part of the surrounding expression using the values shown here.
    Map<String, Object> release
  // Evaluate this part of the surrounding expression using the values shown here.
  ) {}

  // Define an immutable Page value that carries data between layers.
  public record Page(List<Item> items, int page, int size, int total) {}

  // Keep this dependency or setting fixed for the lifetime of the service.
  private final JdbcTemplate db;
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final PreferenceService preferences;
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final RelevanceService relevance;

  // Define this method and its inputs for the following operation.
  public ContentService(
    // Evaluate this part of the surrounding expression using the values shown here.
    JdbcTemplate db,
    // Evaluate this part of the surrounding expression using the values shown here.
    PreferenceService preferences,
    // Evaluate this part of the surrounding expression using the values shown here.
    RelevanceService relevance
  // Evaluate this part of the surrounding expression using the values shown here.
  ) {
    // Store the injected db dependency or setting on this instance.
    this.db = db;
    // Store the injected preferences dependency or setting on this instance.
    this.preferences = preferences;
    // Store the injected relevance dependency or setting on this instance.
    this.relevance = relevance;
  // Close the preceding block or object.
  }

  // Collect SQL filters -> load recent candidates -> score -> sort -> slice into the requested page.
  // Define this method and its inputs for the following operation.
  public Page feed(
    // Calculate or store user for the following steps.
    UUID user,
    // Current search phrase shared by the dashboard pages.
    String search,
    // Content type used by the feed filters.
    String category,
    // Name of the original content provider.
    String source,
    // Calculate or store important only for the following steps.
    boolean importantOnly,
    // Calculate or store sort for the following steps.
    String sort,
    // Zero-based page number sent to the API.
    int page,
    // Maximum number of rows requested on a page.
    int size,
    // IDs of bookmarked items, shared across pages.
    boolean saved,
    // IDs of viewed articles in the shared workspace.
    boolean history,
    // Calculate or store since for the following steps.
    Instant since
  // Evaluate this part of the surrounding expression using the values shown here.
  ) {
    // Check the following condition before continuing.
    if (
      // Allow either this condition or the preceding alternative.
      page < 0 ||
      // Allow either this condition or the preceding alternative.
      size < 1 ||
      // Allow either this condition or the preceding alternative.
      size > 100 ||
      // Evaluate this part of the surrounding expression using the values shown here.
      !List.of("relevant", "latest", "important").contains(sort)
    // Evaluate this part of the surrounding expression using the values shown here.
    ) throw new IllegalArgumentException("Invalid pagination or sorting");
    // Load the viewer's preferences and related-topic set once for this list.
    // Calculate or store p for the following steps.
    var p = preferences.get(user);
    // Calculate or store related for the following steps.
    var related = preferences.related(p.technologies());
    // Calculate or store params for the following steps.
    var params = new ArrayList<Object>();
    // Calculate or store sql for the following steps.
    var sql = new StringBuilder(
      // Read content items.
      "SELECT c.*,s.name AS source_name FROM content_items c JOIN content_sources s ON s.id=c.source_id WHERE TRUE"
    // Close the preceding argument list.
    );
    // EXISTS filters avoid duplicate content rows and isolate saved/history ownership.
    // Check the following condition before continuing.
    if (saved) {
      // Evaluate this part of the surrounding expression using the values shown here.
      sql.append(
        // Read user saved content using bound parameters rather than concatenating user input.
        " AND EXISTS(SELECT 1 FROM user_saved_content b WHERE b.content_id=c.id AND b.user_id=?)"
      // Close the preceding argument list.
      );
      // Evaluate this part of the surrounding expression using the values shown here.
      params.add(user);
    // Close the preceding block or object.
    }
    // Check the following condition before continuing.
    if (history) {
      // Evaluate this part of the surrounding expression using the values shown here.
      sql.append(
        // Read user read history using bound parameters rather than concatenating user input.
        " AND EXISTS(SELECT 1 FROM user_read_history h WHERE h.content_id=c.id AND h.user_id=?)"
      // Close the preceding argument list.
      );
      // Evaluate this part of the surrounding expression using the values shown here.
      params.add(user);
    // Close the preceding block or object.
    }
    // Check the following condition before continuing.
    if (category != null && !category.isBlank()) {
      // Evaluate this part of the surrounding expression using the values shown here.
      sql.append(" AND c.category=?");
      // Evaluate this part of the surrounding expression using the values shown here.
      params.add(category);
    // Close the preceding block or object.
    }
    // Check the following condition before continuing.
    if (source != null && !source.isBlank()) {
      // Evaluate this part of the surrounding expression using the values shown here.
      sql.append(" AND s.name=?");
      // Evaluate this part of the surrounding expression using the values shown here.
      params.add(source);
    // Close the preceding block or object.
    }
    // Check the following condition before continuing.
    if (importantOnly) sql.append(" AND c.important");
    // Check the following condition before continuing.
    if (since != null) {
      // Evaluate this part of the surrounding expression using the values shown here.
      sql.append(" AND c.published_at>=?");
      // Evaluate this part of the surrounding expression using the values shown here.
      params.add(java.sql.Timestamp.from(since));
    // Close the preceding block or object.
    }
    // Every search word must match somewhere; escape LIKE wildcard characters and bind values.
    // Check the following condition before continuing.
    if (search != null) for (String word : search.strip().split("\\s+")) {
      // Check the following condition before continuing.
      if (!word.isBlank()) {
        // Evaluate this part of the surrounding expression using the values shown here.
        sql.append(
          // Read content technology tags using bound parameters rather than concatenating user input.
          " AND (c.title ILIKE ? OR c.description ILIKE ? OR s.name ILIKE ? OR EXISTS(SELECT 1 FROM content_technology_tags ct JOIN technologies t ON t.id=ct.technology_id WHERE ct.content_id=c.id AND t.name ILIKE ?))"
        // Close the preceding argument list.
        );
        // Calculate or store pattern for the following steps.
        String pattern =
          // Supply this literal value to the surrounding call or catalogue entry.
          "%" + word.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
        // Process each entry in the following bounded collection or loop.
        for (int i = 0; i < 4; i++) params.add(pattern);
      // Close the preceding block or object.
      }
    // Close the preceding block or object.
    }
    // Candidate window is bounded to avoid unbounded external-source growth. SQL filters precede scoring.
    // Evaluate this part of the surrounding expression using the values shown here.
    sql.append(" ORDER BY c.published_at DESC LIMIT 1000");
    // Calculate or store candidates for the following steps.
    var candidates = db.queryForList(sql.toString(), params.toArray());
    // Calculate or store scored for the following steps.
    var scored = new ArrayList<Item>();
    // Saved/history views bypass relevance exclusion so preference changes do not hide chosen items.
    // Process each entry in the following bounded collection or loop.
    for (var row : candidates) {
      // Calculate or store item for the following steps.
      var item = map(row, p, related);
      // Check the following condition before continuing.
      if (saved || history || item.relevance() >= 0) scored.add(item);
    // Close the preceding block or object.
    }
    // Relevant sorts by score then recency; important sorts by importance then score.
    // Choose the branch matching this source type or sorting option.
    Comparator<Item> cmp = switch (sort) {
      // Handle the latest source type or sorting option.
      case "latest" -> Comparator.comparing(Item::publishedAt).reversed();
      // Handle the important source type or sorting option.
      case "important" -> Comparator.comparing(Item::important)
        // Evaluate this part of the surrounding expression using the values shown here.
        .reversed()
        // Apply thenComparing to the preceding result to build the next value.
        .thenComparing(Comparator.comparing(Item::relevance).reversed());
      // Handle values not covered by the preceding cases.
      default -> Comparator.comparing(Item::relevance)
        // Evaluate this part of the surrounding expression using the values shown here.
        .reversed()
        // Apply thenComparing to the preceding result to build the next value.
        .thenComparing(Comparator.comparing(Item::publishedAt).reversed());
    // Close the preceding block or object.
    };
    // Evaluate this part of the surrounding expression using the values shown here.
    scored.sort(cmp);
    // Use long multiplication before clamping to avoid page*size integer overflow; total is window-local.
    // Calculate or store start for the following steps.
    int start = (int) Math.min((long) page * size, scored.size());
    // Return the newly constructed response or object to the caller.
    return new Page(
      // Evaluate this part of the surrounding expression using the values shown here.
      scored.subList(start, Math.min(start + size, scored.size())),
      // Pass page to the surrounding call or object.
      page,
      // Pass size to the surrounding call or object.
      size,
      // Evaluate this part of the surrounding expression using the values shown here.
      scored.size()
    // Close the preceding argument list.
    );
  // Close the preceding block or object.
  }

  // Enrich one stored row with tags, relevance, a deterministic reason, and optional source metadata.
  // Define this method and its inputs for the following operation.
  private Item map(Map<String, Object> row, PreferenceService.Preferences p, Set<String> related) {
    // Unique identifier used to address this record.
    var id = (UUID) row.get("id");
    // Technology names used for matching and display.
    var tags = db.queryForList(
      // Read content technology tags using bound parameters rather than concatenating user input.
      "SELECT t.name FROM technologies t JOIN content_technology_tags ct ON ct.technology_id=t.id WHERE ct.content_id=?",
      // Pass String.class to the surrounding call or object.
      String.class,
      // Pass id to the surrounding call or object.
      id
    // Close the preceding argument list.
    );
    // Calculate or store date for the following steps.
    Instant date = ((java.sql.Timestamp) row.get("published_at")).toInstant();
    // Calculate or store score for the following steps.
    double score = relevance.score(
      // Pass tags to the surrounding call or object.
      tags,
      // Evaluate this part of the surrounding expression using the values shown here.
      row.get("title") + " " + row.get("description"),
      // Pass date to the surrounding call or object.
      date,
      // Evaluate this part of the surrounding expression using the values shown here.
      (boolean) row.get("important"),
      // Pass p to the surrounding call or object.
      p,
      // Pass related to the surrounding call or object.
      related,
      // Evaluate this part of the surrounding expression using the values shown here.
      Instant.now()
    // Close the preceding argument list.
    );
    // Calculate or store matched for the following steps.
    var matched = tags.stream().filter(p.technologies()::contains).toList();
    // Explanation of the personalization match.
    String why = matched.isEmpty()
      // Use this value when the preceding condition is true.
      ? "Related discovery or your keywords matched this item."
      // Use this value when the preceding condition is false.
      : "You follow " + String.join(", ", matched) + ".";
    // Return the newly constructed response or object to the caller.
    return new Item(
      // Pass id to the surrounding call or object.
      id,
      // Evaluate this part of the surrounding expression using the values shown here.
      (String) row.get("title"),
      // Evaluate this part of the surrounding expression using the values shown here.
      (String) row.get("description"),
      // Evaluate this part of the surrounding expression using the values shown here.
      (String) row.get("source_name"),
      // Evaluate this part of the surrounding expression using the values shown here.
      (String) row.get("canonical_url"),
      // Pass date to the surrounding call or object.
      date,
      // Pass tags to the surrounding call or object.
      tags,
      // Evaluate this part of the surrounding expression using the values shown here.
      (String) row.get("category"),
      // Evaluate this part of the surrounding expression using the values shown here.
      (boolean) row.get("important"),
      // Pass false to the surrounding call or object.
      false,
      // Pass score to the surrounding call or object.
      score,
      // Pass why to the surrounding call or object.
      why,
      // Evaluate this part of the surrounding expression using the values shown here.
      first(
        // Read github repositories using bound parameters rather than concatenating user input.
        "SELECT full_name,language,stars,forks,updated_at FROM github_repositories WHERE content_id=?",
        // Pass id to the surrounding call or object.
        id
      // Close the preceding argument list.
      ),
      // Read technology releases using bound parameters rather than concatenating user input.
      first("SELECT technology,version FROM technology_releases WHERE content_id=?", id)
    // Close the preceding argument list.
    );
  // Close the preceding block or object.
  }

  // Define this method and its inputs for the following operation.
  private Map<String, Object> first(String sql, UUID id) {
    // Calculate or store rows for the following steps.
    var rows = db.queryForList(sql, id);
    // Return the computed result to the caller.
    return rows.isEmpty() ? Map.of() : rows.getFirst();
  // Close the preceding block or object.
  }

  // Define this method and its inputs for the following operation.
  public Item detail(UUID user, UUID id) {
    // Calculate or store rows for the following steps.
    var rows = db.queryForList(
      // Read content items using bound parameters rather than concatenating user input.
      "SELECT c.*,s.name AS source_name FROM content_items c JOIN content_sources s ON s.id=c.source_id WHERE c.id=?",
      // Pass id to the surrounding call or object.
      id
    // Close the preceding argument list.
    );
    // Check whether the lookup found no matching record.
    if (rows.isEmpty()) throw new ApiError.Failure(HttpStatus.NOT_FOUND, "Article not found.");
    // Calculate or store p for the following steps.
    var p = preferences.get(user);
    // Return the computed result to the caller.
    return map(rows.getFirst(), p, preferences.related(p.technologies()));
  // Close the preceding block or object.
  }

  // Check the article exists, then insert idempotently using the unique user/content pair.
  // Run the following operation in a database transaction; failures roll its writes back.
  @Transactional
  // Define this method and its inputs for the following operation.
  public void save(UUID user, UUID id) {
    // Evaluate this part of the surrounding expression using the values shown here.
    detail(user, id);
    // Evaluate this part of the surrounding expression using the values shown here.
    db.update(
      // Insert user saved content using bound parameters rather than concatenating user input; duplicate-key handling makes this write safe to repeat.
      "INSERT INTO user_saved_content(user_id,content_id) VALUES (?,?) ON CONFLICT DO NOTHING",
      // Pass user to the surrounding call or object.
      user,
      // Pass id to the surrounding call or object.
      id
    // Close the preceding argument list.
    );
  // Close the preceding block or object.
  }

  // Define this method and its inputs for the following operation.
  public void unsave(UUID user, UUID id) {
    // Delete user saved content using bound parameters rather than concatenating user input.
    db.update("DELETE FROM user_saved_content WHERE user_id=? AND content_id=?", user, id);
  // Close the preceding block or object.
  }

  // Define this method and its inputs for the following operation.
  public List<UUID> savedIds(UUID user) {
    // Return the parameterized database result to the caller.
    return db.queryForList(
      // Read user saved content using bound parameters rather than concatenating user input.
      "SELECT content_id FROM user_saved_content WHERE user_id=? ORDER BY created_at DESC",
      // Pass UUID.class to the surrounding call or object.
      UUID.class,
      // Pass user to the surrounding call or object.
      user
    // Close the preceding argument list.
    );
  // Close the preceding block or object.
  }

  // Define this method and its inputs for the following operation.
  public List<UUID> historyIds(UUID user) {
    // Return the parameterized database result to the caller.
    return db.queryForList(
      // Read user read history using bound parameters rather than concatenating user input.
      "SELECT content_id FROM user_read_history WHERE user_id=? ORDER BY viewed_at DESC LIMIT 100",
      // Pass UUID.class to the surrounding call or object.
      UUID.class,
      // Pass user to the surrounding call or object.
      user
    // Close the preceding argument list.
    );
  // Close the preceding block or object.
  }

  // Reopening updates viewed_at instead of creating a duplicate history entry.
  // Define this method and its inputs for the following operation.
  public void viewed(UUID user, UUID id) {
    // Evaluate this part of the surrounding expression using the values shown here.
    detail(user, id);
    // Evaluate this part of the surrounding expression using the values shown here.
    db.update(
      // Insert user read history using bound parameters rather than concatenating user input; duplicate-key handling makes this write safe to repeat.
      "INSERT INTO user_read_history(user_id,content_id) VALUES (?,?) ON CONFLICT(user_id,content_id) DO UPDATE SET viewed_at=now()",
      // Pass user to the surrounding call or object.
      user,
      // Pass id to the surrounding call or object.
      id
    // Close the preceding argument list.
    );
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
