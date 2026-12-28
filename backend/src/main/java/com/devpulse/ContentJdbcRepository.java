package com.devpulse;

import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;

/**
 * Domain repository facade for content feeds, tags, metadata, bookmarks, read history,
 * and ingestion persistence. Retained with its existing class name and backed entirely
 * by Spring Data JPA repositories and Specifications (no JdbcTemplate).
 */
@Repository
public class ContentJdbcRepository {

  private final ContentRepository contentRepo;
  private final ContentSourceRepository contentSources;
  private final ContentTechnologyTagRepository contentTags;
  private final GithubRepoRepository githubRepos;
  private final TechnologyReleaseRepository technologyReleases;
  private final UserSavedContentRepository savedContent;
  private final UserReadHistoryRepository readHistory;

  public ContentJdbcRepository(
      ContentRepository contentRepo,
      ContentSourceRepository contentSources,
      ContentTechnologyTagRepository contentTags,
      GithubRepoRepository githubRepos,
      TechnologyReleaseRepository technologyReleases,
      UserSavedContentRepository savedContent,
      UserReadHistoryRepository readHistory) {
    this.contentRepo = contentRepo;
    this.contentSources = contentSources;
    this.contentTags = contentTags;
    this.githubRepos = githubRepos;
    this.technologyReleases = technologyReleases;
    this.savedContent = savedContent;
    this.readHistory = readHistory;
  }

  public List<ContentEntity> findFeedCandidates(
      UUID userId,
      String search,
      String category,
      String source,
      boolean importantOnly,
      boolean saved,
      boolean history,
      Instant since) {
    Specification<ContentEntity> spec =
        buildFeedSpec(userId, search, category, source, importantOnly, saved, history, since);
    return contentRepo.findBy(
        spec, q -> q.sortBy(Sort.by(Sort.Direction.DESC, "publishedAt")).limit(1000).all());
  }

  public Map<Long, String> findSourceNames() {
    return contentSources.findAll().stream()
        .collect(Collectors.toMap(s -> s.id, s -> s.name));
  }

  public Optional<String> findSourceName(Long sourceId) {
    return contentSources.findById(sourceId).map(s -> s.name);
  }

  public Optional<ContentEntity> findById(UUID id) {
    return contentRepo.findById(id);
  }

  public Map<UUID, List<String>> findTagsByContentIds(List<UUID> ids) {
    return contentTags.findTagsByContentIds(ids).stream()
        .collect(Collectors.groupingBy(
            ContentTechnologyTagRepository.TagRow::getContentId,
            Collectors.mapping(ContentTechnologyTagRepository.TagRow::getName, Collectors.toList())));
  }

  public Map<UUID, Map<String, Object>> findRepositoryMetadata(List<UUID> ids) {
    return githubRepos.findAllById(ids).stream()
        .collect(Collectors.toMap(r -> r.contentId, ContentJdbcRepository::toRepoMap));
  }

  public Map<UUID, Map<String, Object>> findReleaseMetadata(List<UUID> ids) {
    return technologyReleases.findAllById(ids).stream()
        .collect(Collectors.toMap(r -> r.contentId, r -> Map.of("technology", r.technology, "version", r.version)));
  }

  public void saveForUser(UUID userId, UUID contentId) {
    savedContent.insertIgnoreConflict(userId, contentId);
  }

  public void unsaveForUser(UUID userId, UUID contentId) {
    savedContent.deleteByUserAndContent(userId, contentId);
  }

  public List<UUID> findSavedIds(UUID userId) {
    return savedContent.findContentIdsByUserId(userId);
  }

  public List<UUID> findHistoryIds(UUID userId) {
    return readHistory.findRecentContentIdsByUserId(userId, PageRequest.of(0, 100));
  }

  public void recordView(UUID userId, UUID contentId) {
    readHistory.recordView(userId, contentId);
  }

  public int insertContentItem(
      UUID id,
      String title,
      String description,
      String canonicalUrl,
      String fingerprint,
      Long sourceId,
      Instant publishedAt,
      String category,
      String author,
      boolean important) {
    return contentRepo.insertIgnoreConflict(
        id, title, description, canonicalUrl, fingerprint, sourceId, publishedAt, category, author, important);
  }

  public int refreshReleaseDescription(
      String description,
      String canonicalUrl,
      Long sourceId,
      String fingerprint) {
    return contentRepo.refreshReleaseDescription(description, canonicalUrl, sourceId, fingerprint);
  }

  public void insertContentTag(UUID contentId, String technologyName) {
    contentTags.insertIgnoreConflict(contentId, technologyName);
  }

  public void insertGithubRepository(UUID contentId, Map<String, Object> repo) {
    githubRepos.save(new GithubRepositoryEntity(
        contentId,
        (String) repo.get("full_name"),
        (String) repo.get("language"),
        ((Number) repo.get("stars")).longValue(),
        ((Number) repo.get("forks")).longValue(),
        (Instant) repo.get("updated_at")));
  }

  public void insertTechnologyRelease(UUID contentId, String technology, String version) {
    technologyReleases.save(new TechnologyReleaseEntity(contentId, technology, version));
  }

  private static Specification<ContentEntity> buildFeedSpec(
      UUID user,
      String search,
      String category,
      String source,
      boolean importantOnly,
      boolean saved,
      boolean history,
      Instant since) {
    return (root, query, cb) -> {
      var predicates = new ArrayList<Predicate>();
      // EXISTS subqueries avoid duplicate content rows and isolate saved/history ownership.
      if (saved) {
        var sub = query.subquery(Integer.class);
        var b = sub.from(UserSavedContentEntity.class);
        sub.select(cb.literal(1)).where(
            cb.equal(b.get("id").get("contentId"), root.get("id")),
            cb.equal(b.get("id").get("userId"), user));
        predicates.add(cb.exists(sub));
      }
      if (history) {
        var sub = query.subquery(Integer.class);
        var h = sub.from(UserReadHistoryEntity.class);
        sub.select(cb.literal(1)).where(
            cb.equal(h.get("id").get("contentId"), root.get("id")),
            cb.equal(h.get("id").get("userId"), user));
        predicates.add(cb.exists(sub));
      }
      if (category != null && !category.isBlank()) {
        predicates.add(cb.equal(root.get("category"), category));
      }
      if (source != null && !source.isBlank()) {
        var sub = query.subquery(Integer.class);
        var s = sub.from(ContentSourceEntity.class);
        sub.select(cb.literal(1)).where(
            cb.equal(s.get("id"), root.get("sourceId")),
            cb.equal(s.get("name"), source));
        predicates.add(cb.exists(sub));
      }
      if (importantOnly) {
        predicates.add(cb.isTrue(root.get("important")));
      }
      if (since != null) {
        predicates.add(cb.greaterThanOrEqualTo(root.get("publishedAt"), since));
      }
      // Every search word must match somewhere; escape LIKE wildcard characters.
      if (search != null) {
        for (String word : search.strip().split("\\s+")) {
          if (!word.isBlank()) {
            String pattern = "%"
                + word.toLowerCase(Locale.ROOT)
                    .replace("\\", "\\\\")
                    .replace("%", "\\%")
                    .replace("_", "\\_")
                + "%";
            var sourceSub = query.subquery(Integer.class);
            var s = sourceSub.from(ContentSourceEntity.class);
            sourceSub.select(cb.literal(1)).where(
                cb.equal(s.get("id"), root.get("sourceId")),
                cb.like(cb.lower(s.get("name")), pattern, '\\'));

            var tagSub = query.subquery(Integer.class);
            Root<ContentTechnologyTagEntity> ct = tagSub.from(ContentTechnologyTagEntity.class);
            Root<TechnologyEntity> t = tagSub.from(TechnologyEntity.class);
            tagSub.select(cb.literal(1)).where(
                cb.equal(ct.get("id").get("contentId"), root.get("id")),
                cb.equal(t.get("id"), ct.get("id").get("technologyId")),
                cb.like(cb.lower(t.get("name")), pattern, '\\'));

            predicates.add(cb.or(
                cb.like(cb.lower(root.get("title")), pattern, '\\'),
                cb.like(cb.lower(root.get("description")), pattern, '\\'),
                cb.exists(sourceSub),
                cb.exists(tagSub)));
          }
        }
      }
      return cb.and(predicates.toArray(Predicate[]::new));
    };
  }

  private static Map<String, Object> toRepoMap(GithubRepositoryEntity r) {
    var m = new LinkedHashMap<String, Object>();
    m.put("full_name", r.fullName);
    m.put("language", r.language);
    m.put("stars", r.stars);
    m.put("forks", r.forks);
    m.put("updated_at", r.updatedAt);
    return m;
  }
}
