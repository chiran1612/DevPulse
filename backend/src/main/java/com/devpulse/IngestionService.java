package com.devpulse;

import com.fasterxml.jackson.databind.JsonNode;
import com.rometools.rome.io.SyndFeedInput;
import java.io.StringReader;
import java.time.*;
import java.util.*;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.xml.parsers.SAXParserFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.xml.sax.InputSource;

/**
 * Pipeline from configured remote sources to normalized PostgreSQL content. A scheduled
 * run or ADMIN request selects enabled sources, records each run, adapts source payloads
 * to Raw records, and persists each valid item in a separate transaction. Never invents
 * content or publication dates to compensate for source failures.
 */
@Service
public class IngestionService {

  // Provider-neutral intermediate record: actual source timestamps/metrics, not API display state.
  public record Raw(
    String title,
    String description,
    String url,
    Instant publishedAt,
    String category,
    String author,
    boolean important,
    Map<String, Object> repo,
    String version
  ) {}

  private final JdbcTemplate db;
  private final ExternalClient external;
  private final ContentNormalizer normalizer;
  private final TransactionTemplate tx;
  private final boolean enabled;
  private final AtomicBoolean busy = new AtomicBoolean();

  public IngestionService(
    JdbcTemplate db,
    ExternalClient external,
    ContentNormalizer normalizer,
    PlatformTransactionManager manager,
    @Value("${app.ingestion-enabled}") boolean enabled
  ) {
    this.db = db;
    this.external = external;
    this.normalizer = normalizer;
    tx = new TransactionTemplate(manager);
    this.enabled = enabled;
  }

  // fixedDelay waits after a completed scheduled run; the enabled flag gates scheduled work.
  @Scheduled(initialDelay = 15000, fixedDelayString = "${app.ingestion-delay-ms}")
  public void scheduled() {
    if (enabled) sync(null);
  }

  // AtomicBoolean prevents overlapping runs in this JVM only; finally releases the guard.
  public List<Map<String, Object>> sync(Long only) {
    if (!busy.compareAndSet(false, true)) throw new ApiError.Failure(
      org.springframework.http.HttpStatus.CONFLICT,
      "An ingestion run is already active."
    );
    try {
      var sources =
        only == null
          ? db.queryForList("SELECT * FROM content_sources WHERE enabled ORDER BY id")
          : db.queryForList("SELECT * FROM content_sources WHERE enabled AND id=?", only);
      for (var source : sources) syncSource(source);
      return db.queryForList("SELECT * FROM source_sync_history ORDER BY id DESC LIMIT 50");
    } finally {
      busy.set(false);
    }
  }

  // Record RUNNING first; isolate each item transaction and finish with SUCCESS or FAILED counters.
  private void syncSource(Map<String, Object> s) {
    Long id = (Long) s.get("id");
    Long run = db.queryForObject(
      "INSERT INTO source_sync_history(source_id,status) VALUES (?,'RUNNING') RETURNING id",
      Long.class,
      id
    );
    int count = 0,
      inserted = 0;
    try {
      var raw = fetch(s);
      count = raw.size();
      for (var item : raw) {
        try {
          Boolean added = tx.execute(status -> persist(id, (String) s.get("technology"), item));
          if (Boolean.TRUE.equals(added)) inserted++;
        } catch (IllegalArgumentException invalid) {
          /* malformed source item is skipped, never assigned a fabricated date */
        }
      }
      db.update("UPDATE content_sources SET last_synced_at=now() WHERE id=?", id);
      db.update(
        "UPDATE source_sync_history SET finished_at=now(),status='SUCCESS',fetched=?,inserted=? WHERE id=?",
        count,
        inserted,
        run
      );
    } catch (Exception e) {
      String code =
        e.getMessage() != null && e.getMessage().startsWith("SOURCE_")
          ? e.getMessage()
          : e.getClass().getSimpleName();
      db.update(
        "UPDATE source_sync_history SET finished_at=now(),status='FAILED',fetched=?,inserted=?,error_code=? WHERE id=?",
        count,
        inserted,
        code.substring(0, Math.min(100, code.length())),
        run
      );
    }
  }

  // Skip undated/untitled input, normalize and deduplicate, then store tags and optional metadata.
  boolean persist(Long source, String sourceTag, Raw r) {
    if (r.publishedAt() == null || r.title() == null || r.title().isBlank()) return false;
    String title = normalizer.clean(r.title());
    if (title.length() > 1000) title = title.substring(0, 1000);
    String description = normalizer.clean(r.description());
    String url = normalizer.canonical(r.url());
    String hash = normalizer.fingerprint(title, description);
    UUID id = UUID.randomUUID();
    int added = db.update(
      "INSERT INTO content_items(id,title,description,canonical_url,fingerprint,source_id,published_at,category,author,important) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING",
      id,
      title,
      description,
      url,
      hash,
      source,
      java.sql.Timestamp.from(r.publishedAt()),
      r.category(),
      r.author(),
      r.important()
    );
    if (added == 0) return false;
    var tags = normalizer.tags(
      title + " " + description,
      db.queryForList("SELECT name FROM technologies", String.class),
      sourceTag
    );
    for (String tag : tags)
      db.update(
        "INSERT INTO content_technology_tags SELECT ?,id FROM technologies WHERE name=? ON CONFLICT DO NOTHING",
        id,
        tag
      );
    if (!r.repo().isEmpty()) db.update(
      "INSERT INTO github_repositories VALUES (?,?,?,?,?,?)",
      id,
      r.repo().get("full_name"),
      r.repo().get("language"),
      r.repo().get("stars"),
      r.repo().get("forks"),
      java.sql.Timestamp.from((Instant) r.repo().get("updated_at"))
    );
    if (r.version() != null) db.update(
      "INSERT INTO technology_releases VALUES (?,?,?)",
      id,
      sourceTag,
      r.version()
    );
    return true;
  }

  // Each switch branch adapts one real provider format into Raw, leaving unknown dates null.
  public List<Raw> fetch(Map<String, Object> s) throws Exception {
    String type = (String) s.get("type"),
      url = (String) s.get("url");
    var out = new ArrayList<Raw>();
    switch (type) {
      // Reject XML doctypes/external entities before parsing feed entries; take at most 30.
      case "RSS" -> {
        String xml = external.text(url, null);
        var factory = SAXParserFactory.newInstance();
        factory.setNamespaceAware(true);
        factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
        factory.setFeature("http://xml.org/sax/features/external-general-entities", false);
        factory.setFeature("http://xml.org/sax/features/external-parameter-entities", false);
        var reader = factory.newSAXParser().getXMLReader();
        reader.setContentHandler(new org.xml.sax.helpers.DefaultHandler());
        reader.parse(new InputSource(new StringReader(xml)));
        var feed = new SyndFeedInput().build(new StringReader(xml));
        for (var entry : feed.getEntries().stream().limit(30).toList()) {
          var date =
            entry.getPublishedDate() != null ? entry.getPublishedDate() : entry.getUpdatedDate();
          String text = entry.getDescription() != null ? entry.getDescription().getValue() : "";
          String category = (entry.getTitle() + " " + text)
            .toLowerCase(Locale.ROOT)
            .contains("release")
            ? "Release"
            : "News";
          out.add(
            new Raw(
              entry.getTitle(),
              text,
              entry.getLink(),
              date == null ? null : date.toInstant(),
              category,
              entry.getAuthor(),
              false,
              Map.of(),
              null
            )
          );
        }
      }
      // DEV.to supplies tutorial title, description, original URL, author, and publication timestamp.
      case "DEVTO" -> {
        for (var j : external.json(url))
          out.add(
            new Raw(
              j.path("title").asText(),
              j.path("description").asText(),
              j.path("url").asText(),
              instant(j, "published_at"),
              "Tutorial",
              j.path("user").path("name").asText(),
              false,
              Map.of(),
              null
            )
          );
      }
      // Fetch at most 12 story details; ignore deleted stories and entries without a source URL/time.
      case "HN" -> {
        var ids = external.json(url);
        for (int i = 0; i < Math.min(12, ids.size()); i++) {
          var j = external.json(
            "https://hacker-news.firebaseio.com/v0/item/" + ids.get(i).asLong() + ".json"
          );
          if (!j.path("deleted").asBoolean() && j.has("url") && j.has("time")) out.add(
            new Raw(
              j.path("title").asText(),
              j.path("text").asText(""),
              j.path("url").asText(),
              Instant.ofEpochSecond(j.path("time").asLong()),
              "News",
              j.path("by").asText(),
              false,
              Map.of(),
              null
            )
          );
        }
      }
      // Repository search metadata is a snapshot of stars/forks/language and the genuine updated_at.
      case "GITHUB" -> {
        for (var j : external.json(url).path("items")) {
          Instant date = instant(j, "updated_at");
          var repo = new HashMap<String, Object>();
          repo.put("full_name", j.path("full_name").asText());
          repo.put("language", j.path("language").asText(""));
          repo.put("stars", j.path("stargazers_count").asLong());
          repo.put("forks", j.path("forks_count").asLong());
          repo.put("updated_at", date);
          out.add(
            new Raw(
              j.path("full_name").asText(),
              j.path("description").asText(""),
              j.path("html_url").asText(),
              date,
              "GitHub Project",
              j.path("owner").path("login").asText(),
              false,
              repo,
              null
            )
          );
        }
      }
      // Ignore draft releases; only non-prereleases are marked important.
      case "RELEASE" -> {
        for (var j : external.json(url)) {
          if (j.path("draft").asBoolean()) continue;
          out.add(
            new Raw(
              j.path("name").asText(j.path("tag_name").asText()),
              j.path("body").asText(""),
              j.path("html_url").asText(),
              instant(j, "published_at"),
              "Release",
              j.path("author").path("login").asText(),
              !j.path("prerelease").asBoolean(),
              Map.of(),
              j.path("tag_name").asText()
            )
          );
        }
      }
      // Currently queries Spring Security core in Maven, not a full dependency scanner.
      case "OSV" -> {
        var response = external.post(
          url,
          Map.of(
            "package",
            Map.of(
              "name",
              "org.springframework.security:spring-security-core",
              "ecosystem",
              "Maven"
            )
          )
        );
        for (var j : response.path("vulns")) {
          String original = "https://osv.dev/vulnerability/" + j.path("id").asText();
          out.add(
            new Raw(
              j.path("summary").asText(j.path("id").asText()),
              j.path("details").asText(),
              original,
              instant(j, "published"),
              "Security",
              null,
              true,
              Map.of(),
              null
            )
          );
        }
      }
      default -> throw new IllegalArgumentException("Unsupported source type");
    }
    return out;
  }

  // Missing/malformed source timestamps become null; persist skips them rather than guessing.
  static Instant instant(JsonNode j, String key) {
    try {
      return Instant.parse(j.path(key).asText());
    } catch (Exception ignored) {
      return null;
    }
  }
}
