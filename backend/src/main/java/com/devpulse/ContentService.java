package com.devpulse;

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
 * to ContentJdbcRepository (backed by Spring Data JPA and Specifications); Java handles
 * scoring, sorting, and pagination. Bookmark/history associations are scoped by user UUID.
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

  // Filter via JPA Specification -> load up to 1000 candidates -> score -> sort -> slice.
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
    var sourceNames = contentRepo.findSourceNames();
    var scored = new ArrayList<Item>();
    // Saved/history views bypass relevance exclusion so preference changes do not hide chosen items.
    for (var row : candidates) {
      var item = map(row, sourceNames.get(row.sourceId), p, related);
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

  // Enrich one stored entity with tags, relevance, a deterministic reason, and optional metadata.
  private Item map(
      ContentEntity c,
      String sourceName,
      PreferenceService.Preferences p,
      Set<String> related) {
    var tags = contentRepo.findTagsByContentId(c.id);
    double score = relevance.score(
        tags,
        c.title + " " + c.description,
        c.publishedAt,
        c.important,
        p,
        related,
        Instant.now());
    var matched = tags.stream().filter(p.technologies()::contains).toList();
    String why = matched.isEmpty()
        ? "Related discovery or your keywords matched this item."
        : "You follow " + String.join(", ", matched) + ".";
    return new Item(
        c.id,
        c.title,
        c.description,
        sourceName,
        c.canonicalUrl,
        c.publishedAt,
        tags,
        c.category,
        c.important,
        false,
        score,
        why,
        contentRepo.findRepositoryMetadata(c.id),
        contentRepo.findReleaseMetadata(c.id));
  }

  public Item detail(UUID user, UUID id) {
    var entity = requireEntity(id);
    var p = preferences.get(user);
    return map(entity, resolveSourceName(entity.sourceId), p, preferences.related(p.technologies()));
  }

  // Reuse already-loaded reader preferences so callers do not query them twice.
  public Item detail(UUID id, PreferenceService.Preferences p) {
    var entity = requireEntity(id);
    return map(entity, resolveSourceName(entity.sourceId), p, preferences.related(p.technologies()));
  }

  private ContentEntity requireEntity(UUID id) {
    return contentRepo
        .findById(id)
        .orElseThrow(() -> new ApiError.Failure(HttpStatus.NOT_FOUND, "Article not found."));
  }

  private String resolveSourceName(Long sourceId) {
    return contentRepo
        .findSourceName(sourceId)
        .orElseThrow(() -> new ApiError.Failure(HttpStatus.NOT_FOUND, "Article not found."));
  }

  // Check the article exists, then insert idempotently using the unique user/content pair.
  @Transactional
  public void save(UUID user, UUID id) {
    detail(user, id);
    contentRepo.saveForUser(user, id);
  }

  @Transactional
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
  @Transactional
  public void viewed(UUID user, UUID id) {
    detail(user, id);
    contentRepo.recordView(user, id);
  }
}
