package com.devpulse;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Builds API DTOs and personalized lists from stored real content. Persistence is delegated
 * to ContentJdbcRepository; Java handles scoring, sorting, and pagination. Bookmark/history
 * associations are always scoped by the authenticated user UUID.
 */
@Service
public class ContentService {

  // API response shape, separate from entities; demo is false for imported real content.
  public record Item(
      UUID id,
      String title,
      String description,
      String source,
      String url,
      Instant publishedAt,
      List<String> tags,
      String category,
      boolean important,
      boolean demo,
      double relevance,
      String why,
      Map<String, Object> repository,
      Map<String, Object> release) {
  }

  public record Page(List<Item> items, int page, int size, int total) {
  }

  private final ContentJdbcRepository contentRepo;
  private final PreferenceService preferences;
  private final RelevanceService relevance;

  public ContentService(
      ContentJdbcRepository contentRepo,
      PreferenceService preferences,
      RelevanceService relevance) {
    this.contentRepo = contentRepo;
    this.preferences = preferences;
    this.relevance = relevance;
  }

  // Load recent candidates -> score -> sort -> slice into the requested page.
  public Page feed(
      UUID user,
      String search,
      String category,
      String source,
      boolean importantOnly,
      String sort,
      int page,
      int size,
      boolean saved,
      boolean history,
      Instant since) {
    if (page < 0
        || size < 1
        || size > 100
        || !List.of("relevant", "latest", "important").contains(sort)) {
      throw new IllegalArgumentException("Invalid pagination or sorting");
    }
    var p = preferences.get(user);
    var related = preferences.related(p.technologies());
    var candidates = contentRepo.findFeedCandidates(
        user, search, category, source, importantOnly, saved, history, since);
    var scored = new ArrayList<Item>();
    // Saved/history views bypass relevance exclusion so preference changes do not hide chosen items.
    for (var row : candidates) {
      var item = map(row, p, related);
      if (saved || history || item.relevance() >= 0) {
        scored.add(item);
      }
    }
    Comparator<Item> cmp = switch (sort) {
      case "latest" -> Comparator.comparing(Item::publishedAt).reversed();
      case "important" -> Comparator.comparing(Item::important)
          .reversed()
          .thenComparing(Comparator.comparing(Item::relevance).reversed());
      default -> Comparator.comparing(Item::relevance)
          .reversed()
          .thenComparing(Comparator.comparing(Item::publishedAt).reversed());
    };
    scored.sort(cmp);
    // Use long multiplication before clamping to avoid page*size integer overflow.
    int start = (int) Math.min((long) page * size, scored.size());
    return new Page(
        scored.subList(start, Math.min(start + size, scored.size())),
        page,
        size,
        scored.size());
  }

  // Enrich one stored row with tags, relevance, a deterministic reason, and optional source metadata.
  private Item map(Map<String, Object> row, PreferenceService.Preferences p, Set<String> related) {
    var id = (UUID) row.get("id");
    var tags = contentRepo.findTagsByContentId(id);
    Instant date = ((Timestamp) row.get("published_at")).toInstant();
    double score = relevance.score(
        tags,
        row.get("title") + " " + row.get("description"),
        date,
        (boolean) row.get("important"),
        p,
        related,
        Instant.now());
    var matched = tags.stream().filter(p.technologies()::contains).toList();
    String why = matched.isEmpty()
        ? "Related discovery or your keywords matched this item."
        : "You follow " + String.join(", ", matched) + ".";
    return new Item(
        id,
        (String) row.get("title"),
        (String) row.get("description"),
        (String) row.get("source_name"),
        (String) row.get("canonical_url"),
        date,
        tags,
        (String) row.get("category"),
        (boolean) row.get("important"),
        false,
        score,
        why,
        contentRepo.findRepositoryMetadata(id),
        contentRepo.findReleaseMetadata(id));
  }

  public Item detail(UUID user, UUID id) {
    var row = requireRow(id);
    var p = preferences.get(user);
    return map(row, p, preferences.related(p.technologies()));
  }

  // Reuse already-loaded reader preferences so callers do not query them twice.
  public Item detail(UUID id, PreferenceService.Preferences p) {
    return map(requireRow(id), p, preferences.related(p.technologies()));
  }

  private Map<String, Object> requireRow(UUID id) {
    return contentRepo
        .findByIdWithSource(id)
        .orElseThrow(() -> new ApiError.Failure(HttpStatus.NOT_FOUND, "Article not found."));
  }

  // Check the article exists, then insert idempotently using the unique user/content pair.
  @Transactional
  public void save(UUID user, UUID id) {
    detail(user, id);
    contentRepo.saveForUser(user, id);
  }

  public void unsave(UUID user, UUID id) {
    contentRepo.unsaveForUser(user, id);
  }

  public List<UUID> savedIds(UUID user) {
    return contentRepo.findSavedIds(user);
  }

  public List<UUID> historyIds(UUID user) {
    return contentRepo.findHistoryIds(user);
  }

  // Reopening updates viewed_at instead of creating a duplicate history entry.
  public void viewed(UUID user, UUID id) {
    detail(user, id);
    contentRepo.recordView(user, id);
  }
}
