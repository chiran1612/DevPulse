package com.devpulse;

import com.rometools.rome.io.SyndFeedInput;
import java.io.StringReader;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.xml.parsers.SAXParserFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.xml.sax.InputSource;
import tools.jackson.databind.JsonNode;

/**
 * Pipeline from configured remote sources to normalized PostgreSQL content. A scheduled
 * run or ADMIN request selects enabled sources, records each run, adapts source payloads
 * to Raw records, and delegates persistence to JPA-backed domain repositories inside a
 * per-item transaction managed by {@link DatabaseConnection}. Never invents content or
 * publication dates to compensate for source failures.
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
      String version) {
  }

  private final DatabaseConnection db;
  private final SourceSyncRepository sourceSync;
  private final ContentJdbcRepository contentRepo;
  private final PreferenceRepository preferences;
  private final ExternalClient external;
  private final ContentNormalizer normalizer;
  private final boolean enabled;
  private final AtomicBoolean busy = new AtomicBoolean();

  public IngestionService(
      DatabaseConnection db,
      SourceSyncRepository sourceSync,
      ContentJdbcRepository contentRepo,
      PreferenceRepository preferences,
      ExternalClient external,
      ContentNormalizer normalizer,
      @Value("${app.ingestion-enabled}") boolean enabled) {
    this.db = db;
    this.sourceSync = sourceSync;
    this.contentRepo = contentRepo;
    this.preferences = preferences;
    this.external = external;
    this.normalizer = normalizer;
    this.enabled = enabled;
  }

  public List<Map<String, Object>> sources() {
    return sourceSync.findAllSources();
  }

  @Transactional
  public void setSourceEnabled(Long id, boolean isEnabled) {
    if (sourceSync.setSourceEnabled(id, isEnabled) == 0) {
      throw new ApiError.Failure(HttpStatus.NOT_FOUND, "Source not found.");
    }
  }

  public List<Map<String, Object>> syncHistory() {
    return sourceSync.findRecentSyncHistory(100);
  }

  // fixedDelay waits after a completed scheduled run; the enabled flag gates scheduled work.
  @Scheduled(initialDelay = 15000, fixedDelayString = "${app.ingestion-delay-ms}")
  public void scheduled() {
    if (enabled) {
      sync(null);
    }
  }

  // AtomicBoolean prevents overlapping runs in this JVM only; finally releases the guard.
  public List<Map<String, Object>> sync(Long only) {
    if (!busy.compareAndSet(false, true)) {
      throw new ApiError.Failure(HttpStatus.CONFLICT, "An ingestion run is already active.");
    }
    try {
      var sources = only == null
          ? sourceSync.findEnabledSources()
          : sourceSync.findEnabledSourceById(only).stream().toList();
      for (var source : sources) {
        syncSource(source);
      }
      return sourceSync.findRecentSyncHistory(50);
    } finally {
      busy.set(false);
    }
  }

  // Record RUNNING first; isolate each item transaction and finish with SUCCESS or FAILED counters.
  private void syncSource(Map<String, Object> s) {
    Long id = (Long) s.get("id");
    Long run = sourceSync.createSyncRun(id);
    int count = 0;
    int inserted = 0;
    try {
      var raw = fetch(s);
      count = raw.size();
      for (var item : raw) {
        try {
          Boolean added = db.inTransaction(() -> persist(id, (String) s.get("technology"), item));
          if (Boolean.TRUE.equals(added)) {
            inserted++;
          }
        } catch (IllegalArgumentException invalid) {
          /* malformed source item is skipped, never assigned a fabricated date */
        }
      }
      sourceSync.markSourceSynced(id);
      sourceSync.completeSyncRun(run, count, inserted);
    } catch (Exception e) {
      String code = e.getMessage() != null && e.getMessage().startsWith("SOURCE_")
          ? e.getMessage()
          : e.getClass().getSimpleName();
      sourceSync.failSyncRun(run, count, inserted, code.substring(0, Math.min(100, code.length())));
    }
  }

  // Skip undated/untitled input, normalize and deduplicate, then store tags and optional metadata.
  boolean persist(Long source, String sourceTag, Raw r) {
    if (r.publishedAt() == null || r.title() == null || r.title().isBlank()) {
      return false;
    }
    String title = normalizer.clean(r.title());
    if (title.length() > 1000) {
      title = title.substring(0, 1000);
    }
    // GitHub release bodies use line breaks for Markdown headings and lists.
    String description = r.version() != null
        ? Objects.requireNonNullElse(r.description(), "").strip()
        : normalizer.clean(r.description());
    String url = normalizer.canonical(r.url());
    String hash = normalizer.fingerprint(title, description);
    UUID id = UUID.randomUUID();
    int added = contentRepo.insertContentItem(
        id,
        title,
        description,
        url,
        hash,
        source,
        r.publishedAt(),
        r.category(),
        r.author(),
        r.important());
    if (added == 0) {
      // Restore Markdown for the same release when the source sends it again.
      if (r.version() != null && !description.isBlank()) {
        contentRepo.refreshReleaseDescription(description, url, source, hash);
      }
      return false;
    }
    var tags = normalizer.tags(
        title + " " + description,
        preferences.findAllTechnologyNames(),
        sourceTag);
    for (String tag : tags) {
      contentRepo.insertContentTag(id, tag);
    }
    if (!r.repo().isEmpty()) {
      contentRepo.insertGithubRepository(id, r.repo());
    }
    if (r.version() != null) {
      contentRepo.insertTechnologyRelease(id, sourceTag, r.version());
    }
    return true;
  }

  // Each switch branch adapts one real provider format into Raw, leaving unknown dates null.
  public List<Raw> fetch(Map<String, Object> s) throws Exception {
    String type = (String) s.get("type");
    String url = (String) s.get("url");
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
          var date = entry.getPublishedDate() != null
              ? entry.getPublishedDate()
              : entry.getUpdatedDate();
          String text = entry.getDescription() != null ? entry.getDescription().getValue() : "";
          String category = (entry.getTitle() + " " + text)
              .toLowerCase(Locale.ROOT)
              .contains("release") ? "Release" : "News";
          out.add(new Raw(
              entry.getTitle(),
              text,
              entry.getLink(),
              date == null ? null : date.toInstant(),
              category,
              entry.getAuthor(),
              false,
              Map.of(),
              null));
        }
      }
      // DEV.to supplies tutorial title, description, original URL, author, and publication timestamp.
      case "DEVTO" -> {
        for (var j : external.json(url)) {
          out.add(new Raw(
              j.path("title").asText(),
              j.path("description").asText(),
              j.path("url").asText(),
              instant(j, "published_at"),
              "Tutorial",
              j.path("user").path("name").asText(),
              false,
              Map.of(),
              null));
        }
      }
      // Fetch at most 12 story details; ignore deleted stories and entries without a source URL/time.
      case "HN" -> {
        var ids = external.json(url);
        for (int i = 0; i < Math.min(12, ids.size()); i++) {
          var j = external.json(
              "https://hacker-news.firebaseio.com/v0/item/" + ids.get(i).asLong() + ".json");
          if (!j.path("deleted").asBoolean() && j.has("url") && j.has("time")) {
            out.add(new Raw(
                j.path("title").asText(),
                j.path("text").asText(""),
                j.path("url").asText(),
                Instant.ofEpochSecond(j.path("time").asLong()),
                "News",
                j.path("by").asText(),
                false,
                Map.of(),
                null));
          }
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
          out.add(new Raw(
              j.path("full_name").asText(),
              j.path("description").asText(""),
              j.path("html_url").asText(),
              date,
              "GitHub Project",
              j.path("owner").path("login").asText(),
              false,
              repo,
              null));
        }
      }
      // Ignore draft releases; only non-prereleases are marked important.
      case "RELEASE" -> {
        for (var j : external.json(url)) {
          if (j.path("draft").asBoolean()) {
            continue;
          }
          out.add(new Raw(
              j.path("name").asText(j.path("tag_name").asText()),
              j.path("body").asText(""),
              j.path("html_url").asText(),
              instant(j, "published_at"),
              "Release",
              j.path("author").path("login").asText(),
              !j.path("prerelease").asBoolean(),
              Map.of(),
              j.path("tag_name").asText()));
        }
      }
      // Currently queries Spring Security core in Maven, not a full dependency scanner.
      case "OSV" -> {
        var response = external.post(
            url,
            Map.of(
                "package",
                Map.of(
                    "name", "org.springframework.security:spring-security-core",
                    "ecosystem", "Maven")));
        for (var j : response.path("vulns")) {
          String original = "https://osv.dev/vulnerability/" + j.path("id").asText();
          out.add(new Raw(
              j.path("summary").asText(j.path("id").asText()),
              j.path("details").asText(),
              original,
              instant(j, "published"),
              "Security",
              null,
              true,
              Map.of(),
              null));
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
