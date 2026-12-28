package com.devpulse;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Repository;

/**
 * Parameterized JDBC repository for content joins, feed filtering, saved/history
 * associations, tags, and source metadata. Single-entity JPA operations remain on
 * {@link ContentRepository}.
 */
@Repository
public class ContentJdbcRepository {

  private final DatabaseConnection db;

  public ContentJdbcRepository(DatabaseConnection db) {
    this.db = db;
  }

  public List<Map<String, Object>> findFeedCandidates(
      UUID userId,
      String search,
      String category,
      String source,
      boolean importantOnly,
      boolean saved,
      boolean history,
      Instant since) {
    var params = new ArrayList<Object>();
    var sql = new StringBuilder(
        "SELECT c.*,s.name AS source_name FROM content_items c JOIN content_sources s ON s.id=c.source_id WHERE TRUE");
    // EXISTS filters avoid duplicate content rows and isolate saved/history ownership.
    if (saved) {
      sql.append(
          " AND EXISTS(SELECT 1 FROM user_saved_content b WHERE b.content_id=c.id AND b.user_id=?)");
      params.add(userId);
    }
    if (history) {
      sql.append(
          " AND EXISTS(SELECT 1 FROM user_read_history h WHERE h.content_id=c.id AND h.user_id=?)");
      params.add(userId);
    }
    if (category != null && !category.isBlank()) {
      sql.append(" AND c.category=?");
      params.add(category);
    }
    if (source != null && !source.isBlank()) {
      sql.append(" AND s.name=?");
      params.add(source);
    }
    if (importantOnly) {
      sql.append(" AND c.important");
    }
    if (since != null) {
      sql.append(" AND c.published_at>=?");
      params.add(Timestamp.from(since));
    }
    // Every search word must match somewhere; escape LIKE wildcard characters and bind values.
    if (search != null) {
      for (String word : search.strip().split("\\s+")) {
        if (!word.isBlank()) {
          sql.append(
              " AND (c.title ILIKE ? OR c.description ILIKE ? OR s.name ILIKE ? OR EXISTS(SELECT 1 FROM content_technology_tags ct JOIN technologies t ON t.id=ct.technology_id WHERE ct.content_id=c.id AND t.name ILIKE ?))");
          String pattern =
              "%" + word.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
          for (int i = 0; i < 4; i++) {
            params.add(pattern);
          }
        }
      }
    }
    // Candidate window is bounded to avoid unbounded external-source growth.
    sql.append(" ORDER BY c.published_at DESC LIMIT 1000");
    return db.queryForList(sql.toString(), params.toArray());
  }

  public Optional<Map<String, Object>> findByIdWithSource(UUID id) {
    var rows = db.queryForList(
        "SELECT c.*,s.name AS source_name FROM content_items c JOIN content_sources s ON s.id=c.source_id WHERE c.id=?",
        id);
    return rows.isEmpty() ? Optional.empty() : Optional.of(rows.getFirst());
  }

  public List<String> findTagsByContentId(UUID id) {
    return db.queryForList(
        "SELECT t.name FROM technologies t JOIN content_technology_tags ct ON ct.technology_id=t.id WHERE ct.content_id=?",
        String.class,
        id);
  }

  public Map<String, Object> findRepositoryMetadata(UUID contentId) {
    return first(
        "SELECT full_name,language,stars,forks,updated_at FROM github_repositories WHERE content_id=?",
        contentId);
  }

  public Map<String, Object> findReleaseMetadata(UUID contentId) {
    return first(
        "SELECT technology,version FROM technology_releases WHERE content_id=?",
        contentId);
  }

  public void saveForUser(UUID userId, UUID contentId) {
    db.update(
        "INSERT INTO user_saved_content(user_id,content_id) VALUES (?,?) ON CONFLICT DO NOTHING",
        userId,
        contentId);
  }

  public void unsaveForUser(UUID userId, UUID contentId) {
    db.update(
        "DELETE FROM user_saved_content WHERE user_id=? AND content_id=?",
        userId,
        contentId);
  }

  public List<UUID> findSavedIds(UUID userId) {
    return db.queryForList(
        "SELECT content_id FROM user_saved_content WHERE user_id=? ORDER BY created_at DESC",
        UUID.class,
        userId);
  }

  public List<UUID> findHistoryIds(UUID userId) {
    return db.queryForList(
        "SELECT content_id FROM user_read_history WHERE user_id=? ORDER BY viewed_at DESC LIMIT 100",
        UUID.class,
        userId);
  }

  public void recordView(UUID userId, UUID contentId) {
    db.update(
        "INSERT INTO user_read_history(user_id,content_id) VALUES (?,?) ON CONFLICT(user_id,content_id) DO UPDATE SET viewed_at=now()",
        userId,
        contentId);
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
    return db.update(
        "INSERT INTO content_items(id,title,description,canonical_url,fingerprint,source_id,published_at,category,author,important) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING",
        id,
        title,
        description,
        canonicalUrl,
        fingerprint,
        sourceId,
        Timestamp.from(publishedAt),
        category,
        author,
        important);
  }

  public int refreshReleaseDescription(
      String description,
      String canonicalUrl,
      Long sourceId,
      String fingerprint) {
    return db.update(
        """
            UPDATE content_items
            SET description = ?
            WHERE canonical_url = ?
              AND source_id = ?
              AND fingerprint = ?
              AND description IS DISTINCT FROM ?
            """,
        description,
        canonicalUrl,
        sourceId,
        fingerprint,
        description);
  }

  public void insertContentTag(UUID contentId, String technologyName) {
    db.update(
        "INSERT INTO content_technology_tags SELECT ?,id FROM technologies WHERE name=? ON CONFLICT DO NOTHING",
        contentId,
        technologyName);
  }

  public void insertGithubRepository(UUID contentId, Map<String, Object> repo) {
    db.update(
        "INSERT INTO github_repositories VALUES (?,?,?,?,?,?)",
        contentId,
        repo.get("full_name"),
        repo.get("language"),
        repo.get("stars"),
        repo.get("forks"),
        Timestamp.from((Instant) repo.get("updated_at")));
  }

  public void insertTechnologyRelease(UUID contentId, String technology, String version) {
    db.update(
        "INSERT INTO technology_releases VALUES (?,?,?)",
        contentId,
        technology,
        version);
  }

  private Map<String, Object> first(String sql, UUID id) {
    var rows = db.queryForList(sql, id);
    return rows.isEmpty() ? Map.of() : rows.getFirst();
  }
}
