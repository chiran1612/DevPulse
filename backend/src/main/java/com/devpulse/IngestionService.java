// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import com.fasterxml.jackson.databind.JsonNode for use in this class.
import com.fasterxml.jackson.databind.JsonNode;
// Import com.rometools.rome.io.SyndFeedInput for use in this class.
import com.rometools.rome.io.SyndFeedInput;
// Import java.io.StringReader for use in this class.
import java.io.StringReader;
// Import java.time.* for use in this class.
import java.time.*;
// Import java.util.* for use in this class.
import java.util.*;
// Import java.util.concurrent.atomic.AtomicBoolean for use in this class.
import java.util.concurrent.atomic.AtomicBoolean;
// Import javax.xml.parsers.SAXParserFactory for use in this class.
import javax.xml.parsers.SAXParserFactory;
// Import org.springframework.beans.factory.annotation.Value for use in this class.
import org.springframework.beans.factory.annotation.Value;
// Import org.springframework.jdbc.core.JdbcTemplate for use in this class.
import org.springframework.jdbc.core.JdbcTemplate;
// Import org.springframework.scheduling.annotation.Scheduled for use in this class.
import org.springframework.scheduling.annotation.Scheduled;
// Import org.springframework.stereotype.Service for use in this class.
import org.springframework.stereotype.Service;
// Import org.springframework.transaction.PlatformTransactionManager for use in this class.
import org.springframework.transaction.PlatformTransactionManager;
// Import org.springframework.transaction.support.TransactionTemplate for use in this class.
import org.springframework.transaction.support.TransactionTemplate;
// Import org.xml.sax.InputSource for use in this class.
import org.xml.sax.InputSource;

/**
 * Pipeline from configured remote sources to normalized PostgreSQL content. A scheduled
 * run or ADMIN request selects enabled sources, records each run, adapts source payloads
 * to Raw records, and persists each valid item in a separate transaction. Never invents
 * content or publication dates to compensate for source failures.
 */
// Register this class as a Spring-managed business service.
@Service
// Define IngestionService and its dependencies and operations.
public class IngestionService {

  // Provider-neutral intermediate record: actual source timestamps/metrics, not API display state.
  // Define an immutable Raw value that carries data between layers.
  public record Raw(
    // Human-readable title shown in the reading list.
    String title,
    // Short source description shown beneath the title.
    String description,
    // Original source address, not a DevPulse-generated article.
    String url,
    // Publication time supplied by the original source.
    Instant publishedAt,
    // Content type used by the feed filters.
    String category,
    // Author supplied by the original source.
    String author,
    // Whether the source item deserves priority attention.
    boolean important,
    // Evaluate this part of the surrounding expression using the values shown here.
    Map<String, Object> repo,
    // Calculate or store version for the following steps.
    String version
  // Evaluate this part of the surrounding expression using the values shown here.
  ) {}

  // Keep this dependency or setting fixed for the lifetime of the service.
  private final JdbcTemplate db;
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final ExternalClient external;
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final ContentNormalizer normalizer;
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final TransactionTemplate tx;
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final boolean enabled;
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final AtomicBoolean busy = new AtomicBoolean();

  // Define this method and its inputs for the following operation.
  public IngestionService(
    // Evaluate this part of the surrounding expression using the values shown here.
    JdbcTemplate db,
    // Evaluate this part of the surrounding expression using the values shown here.
    ExternalClient external,
    // Evaluate this part of the surrounding expression using the values shown here.
    ContentNormalizer normalizer,
    // Evaluate this part of the surrounding expression using the values shown here.
    PlatformTransactionManager manager,
    // Inject the deployment setting shown below, instead of hardcoding its value.
    @Value("${app.ingestion-enabled}") boolean enabled
  // Evaluate this part of the surrounding expression using the values shown here.
  ) {
    // Store the injected db dependency or setting on this instance.
    this.db = db;
    // Store the injected external dependency or setting on this instance.
    this.external = external;
    // Store the injected normalizer dependency or setting on this instance.
    this.normalizer = normalizer;
    // Evaluate this part of the surrounding expression using the values shown here.
    tx = new TransactionTemplate(manager);
    // Store the injected enabled dependency or setting on this instance.
    this.enabled = enabled;
  // Close the preceding block or object.
  }

  // fixedDelay waits after a completed scheduled run; the enabled flag gates scheduled work.
  // Configure when Spring automatically runs the following job.
  @Scheduled(initialDelay = 15000, fixedDelayString = "${app.ingestion-delay-ms}")
  // Define this method and its inputs for the following operation.
  public void scheduled() {
    // Check whether the scheduled operation is enabled.
    if (enabled) sync(null);
  // Close the preceding block or object.
  }

  // AtomicBoolean prevents overlapping runs in this JVM only; finally releases the guard.
  // Define this method and its inputs for the following operation.
  public List<Map<String, Object>> sync(Long only) {
    // Check the following condition before continuing.
    if (!busy.compareAndSet(false, true)) throw new ApiError.Failure(
      // Pass org.springframework.http.HttpStatus.CONFLICT to the surrounding call or object.
      org.springframework.http.HttpStatus.CONFLICT,
      // Supply this literal value to the surrounding call or catalogue entry.
      "An ingestion run is already active."
    // Close the preceding argument list.
    );
    // Start work whose failures are handled by the following catch block.
    try {
      // Calculate or store sources for the following steps.
      var sources =
        // Evaluate this part of the surrounding expression using the values shown here.
        only == null
          // Read content sources using bound parameters rather than concatenating user input.
          ? db.queryForList("SELECT * FROM content_sources WHERE enabled ORDER BY id")
          // Read content sources using bound parameters rather than concatenating user input.
          : db.queryForList("SELECT * FROM content_sources WHERE enabled AND id=?", only);
      // Process each entry in the following bounded collection or loop.
      for (var source : sources) syncSource(source);
      // Read source sync history.
      return db.queryForList("SELECT * FROM source_sync_history ORDER BY id DESC LIMIT 50");
    // Run cleanup whether the preceding operation succeeds or fails.
    } finally {
      // Evaluate this part of the surrounding expression using the values shown here.
      busy.set(false);
    // Close the preceding block or object.
    }
  // Close the preceding block or object.
  }

  // Record RUNNING first; isolate each item transaction and finish with SUCCESS or FAILED counters.
  // Define this method and its inputs for the following operation.
  private void syncSource(Map<String, Object> s) {
    // Unique identifier used to address this record.
    Long id = (Long) s.get("id");
    // Calculate or store run for the following steps.
    Long run = db.queryForObject(
      // Insert source sync history using bound parameters rather than concatenating user input.
      "INSERT INTO source_sync_history(source_id,status) VALUES (?,'RUNNING') RETURNING id",
      // Pass Long.class to the surrounding call or object.
      Long.class,
      // Pass id to the surrounding call or object.
      id
    // Close the preceding argument list.
    );
    // Calculate or store count for the following steps.
    int count = 0,
      // Evaluate this part of the surrounding expression using the values shown here.
      inserted = 0;
    // Start work whose failures are handled by the following catch block.
    try {
      // Calculate or store raw for the following steps.
      var raw = fetch(s);
      // Evaluate this part of the surrounding expression using the values shown here.
      count = raw.size();
      // Process each entry in the following bounded collection or loop.
      for (var item : raw) {
        // Start work whose failures are handled by the following catch block.
        try {
          // Evaluate this part of the surrounding expression using the values shown here.
          Boolean added = tx.execute(status -> persist(id, (String) s.get("technology"), item));
          // Check the following condition before continuing.
          if (Boolean.TRUE.equals(added)) inserted++;
        // Handle a failure from the preceding operation without pretending it succeeded.
        } catch (IllegalArgumentException invalid) {
          /* malformed source item is skipped, never assigned a fabricated date */
        // Close the preceding block or object.
        }
      // Close the preceding block or object.
      }
      // Evaluate this part of the surrounding expression using the values shown here.
      db.update("UPDATE content_sources SET last_synced_at=now() WHERE id=?", id);
      // Evaluate this part of the surrounding expression using the values shown here.
      db.update(
        // Supply this literal value to the surrounding call or catalogue entry.
        "UPDATE source_sync_history SET finished_at=now(),status='SUCCESS',fetched=?,inserted=? WHERE id=?",
        // Pass count to the surrounding call or object.
        count,
        // Pass inserted to the surrounding call or object.
        inserted,
        // Pass run to the surrounding call or object.
        run
      // Close the preceding argument list.
      );
    // Handle a failure from the preceding operation without pretending it succeeded.
    } catch (Exception e) {
      // Calculate or store code for the following steps.
      String code =
        // Require this condition as well as the preceding condition.
        e.getMessage() != null && e.getMessage().startsWith("SOURCE_")
          // Use this value when the preceding condition is true.
          ? e.getMessage()
          // Use this value when the preceding condition is false.
          : e.getClass().getSimpleName();
      // Evaluate this part of the surrounding expression using the values shown here.
      db.update(
        // Supply this literal value to the surrounding call or catalogue entry.
        "UPDATE source_sync_history SET finished_at=now(),status='FAILED',fetched=?,inserted=?,error_code=? WHERE id=?",
        // Pass count to the surrounding call or object.
        count,
        // Pass inserted to the surrounding call or object.
        inserted,
        // Evaluate this part of the surrounding expression using the values shown here.
        code.substring(0, Math.min(100, code.length())),
        // Pass run to the surrounding call or object.
        run
      // Close the preceding argument list.
      );
    // Close the preceding block or object.
    }
  // Close the preceding block or object.
  }

  // Skip undated/untitled input, normalize and deduplicate, then store tags and optional metadata.
  // Calculate or store persist for the following steps.
  boolean persist(Long source, String sourceTag, Raw r) {
    // Check the following condition before continuing.
    if (r.publishedAt() == null || r.title() == null || r.title().isBlank()) return false;
    // Human-readable title shown in the reading list.
    String title = normalizer.clean(r.title());
    // Check the following condition before continuing.
    if (title.length() > 1000) title = title.substring(0, 1000);
    // Short source description shown beneath the title.
    String description = normalizer.clean(r.description());
    // Original source address, not a DevPulse-generated article.
    String url = normalizer.canonical(r.url());
    // Calculate or store hash for the following steps.
    String hash = normalizer.fingerprint(title, description);
    // Unique identifier used to address this record.
    UUID id = UUID.randomUUID();
    // Calculate or store added for the following steps.
    int added = db.update(
      // Insert content items using bound parameters rather than concatenating user input; duplicate-key handling makes this write safe to repeat.
      "INSERT INTO content_items(id,title,description,canonical_url,fingerprint,source_id,published_at,category,author,important) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING",
      // Pass id to the surrounding call or object.
      id,
      // Pass title to the surrounding call or object.
      title,
      // Pass description to the surrounding call or object.
      description,
      // Pass url to the surrounding call or object.
      url,
      // Pass hash to the surrounding call or object.
      hash,
      // Pass source to the surrounding call or object.
      source,
      // Evaluate this part of the surrounding expression using the values shown here.
      java.sql.Timestamp.from(r.publishedAt()),
      // Evaluate this part of the surrounding expression using the values shown here.
      r.category(),
      // Evaluate this part of the surrounding expression using the values shown here.
      r.author(),
      // Evaluate this part of the surrounding expression using the values shown here.
      r.important()
    // Close the preceding argument list.
    );
    // Check the following condition before continuing.
    if (added == 0) return false;
    // Technology names used for matching and display.
    var tags = normalizer.tags(
      // Evaluate this part of the surrounding expression using the values shown here.
      title + " " + description,
      // Read technologies.
      db.queryForList("SELECT name FROM technologies", String.class),
      // Pass sourceTag to the surrounding call or object.
      sourceTag
    // Close the preceding argument list.
    );
    // Process each entry in the following bounded collection or loop.
    for (String tag : tags)
      // Evaluate this part of the surrounding expression using the values shown here.
      db.update(
        // Insert content technology tags using bound parameters rather than concatenating user input; duplicate-key handling makes this write safe to repeat.
        "INSERT INTO content_technology_tags SELECT ?,id FROM technologies WHERE name=? ON CONFLICT DO NOTHING",
        // Pass id to the surrounding call or object.
        id,
        // Pass tag to the surrounding call or object.
        tag
      // Close the preceding argument list.
      );
    // Check the following condition before continuing.
    if (!r.repo().isEmpty()) db.update(
      // Insert github repositories using bound parameters rather than concatenating user input.
      "INSERT INTO github_repositories VALUES (?,?,?,?,?,?)",
      // Pass id to the surrounding call or object.
      id,
      // Evaluate this part of the surrounding expression using the values shown here.
      r.repo().get("full_name"),
      // Evaluate this part of the surrounding expression using the values shown here.
      r.repo().get("language"),
      // Evaluate this part of the surrounding expression using the values shown here.
      r.repo().get("stars"),
      // Evaluate this part of the surrounding expression using the values shown here.
      r.repo().get("forks"),
      // Evaluate this part of the surrounding expression using the values shown here.
      java.sql.Timestamp.from((Instant) r.repo().get("updated_at"))
    // Close the preceding argument list.
    );
    // Check the following condition before continuing.
    if (r.version() != null) db.update(
      // Insert technology releases using bound parameters rather than concatenating user input.
      "INSERT INTO technology_releases VALUES (?,?,?)",
      // Pass id to the surrounding call or object.
      id,
      // Pass sourceTag to the surrounding call or object.
      sourceTag,
      // Evaluate this part of the surrounding expression using the values shown here.
      r.version()
    // Close the preceding argument list.
    );
    // Return the computed result to the caller.
    return true;
  // Close the preceding block or object.
  }

  // Each switch branch adapts one real provider format into Raw, leaving unknown dates null.
  // Send the HTTP request to the separately hosted Spring Boot API.
  public List<Raw> fetch(Map<String, Object> s) throws Exception {
    // Calculate or store type for the following steps.
    String type = (String) s.get("type"),
      // Evaluate this part of the surrounding expression using the values shown here.
      url = (String) s.get("url");
    // Calculate or store out for the following steps.
    var out = new ArrayList<Raw>();
    // Choose the branch matching this source type or sorting option.
    switch (type) {
      // Reject XML doctypes/external entities before parsing feed entries; take at most 30.
      // Handle the RSS source type or sorting option.
      case "RSS" -> {
        // Calculate or store xml for the following steps.
        String xml = external.text(url, null);
        // Calculate or store factory for the following steps.
        var factory = SAXParserFactory.newInstance();
        // Update namespace aware so React refreshes the affected view.
        factory.setNamespaceAware(true);
        // Update feature so React refreshes the affected view.
        factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
        // Update feature so React refreshes the affected view.
        factory.setFeature("http://xml.org/sax/features/external-general-entities", false);
        // Update feature so React refreshes the affected view.
        factory.setFeature("http://xml.org/sax/features/external-parameter-entities", false);
        // Calculate or store reader for the following steps.
        var reader = factory.newSAXParser().getXMLReader();
        // Update content handler so React refreshes the affected view.
        reader.setContentHandler(new org.xml.sax.helpers.DefaultHandler());
        // Evaluate this part of the surrounding expression using the values shown here.
        reader.parse(new InputSource(new StringReader(xml)));
        // Calculate or store feed for the following steps.
        var feed = new SyndFeedInput().build(new StringReader(xml));
        // Process each entry in the following bounded collection or loop.
        for (var entry : feed.getEntries().stream().limit(30).toList()) {
          // Calculate or store date for the following steps.
          var date =
            // Evaluate this part of the surrounding expression using the values shown here.
            entry.getPublishedDate() != null ? entry.getPublishedDate() : entry.getUpdatedDate();
          // Calculate or store text for the following steps.
          String text = entry.getDescription() != null ? entry.getDescription().getValue() : "";
          // Content type used by the feed filters.
          String category = (entry.getTitle() + " " + text)
            // Evaluate this part of the surrounding expression using the values shown here.
            .toLowerCase(Locale.ROOT)
            // Evaluate this part of the surrounding expression using the values shown here.
            .contains("release")
            // Use this value when the preceding condition is true.
            ? "Release"
            // Use this value when the preceding condition is false.
            : "News";
          // Evaluate this part of the surrounding expression using the values shown here.
          out.add(
            // Evaluate this part of the surrounding expression using the values shown here.
            new Raw(
              // Evaluate this part of the surrounding expression using the values shown here.
              entry.getTitle(),
              // Pass text to the surrounding call or object.
              text,
              // Evaluate this part of the surrounding expression using the values shown here.
              entry.getLink(),
              // Evaluate this part of the surrounding expression using the values shown here.
              date == null ? null : date.toInstant(),
              // Pass category to the surrounding call or object.
              category,
              // Evaluate this part of the surrounding expression using the values shown here.
              entry.getAuthor(),
              // Pass false to the surrounding call or object.
              false,
              // Evaluate this part of the surrounding expression using the values shown here.
              Map.of(),
              // Pass null to the surrounding call or object.
              null
            // Close the preceding argument list.
            )
          // Close the preceding argument list.
          );
        // Close the preceding block or object.
        }
      // Close the preceding block or object.
      }
      // DEV.to supplies tutorial title, description, original URL, author, and publication timestamp.
      // Handle the DEVTO source type or sorting option.
      case "DEVTO" -> {
        // Process each entry in the following bounded collection or loop.
        for (var j : external.json(url))
          // Evaluate this part of the surrounding expression using the values shown here.
          out.add(
            // Evaluate this part of the surrounding expression using the values shown here.
            new Raw(
              // Evaluate this part of the surrounding expression using the values shown here.
              j.path("title").asText(),
              // Evaluate this part of the surrounding expression using the values shown here.
              j.path("description").asText(),
              // Evaluate this part of the surrounding expression using the values shown here.
              j.path("url").asText(),
              // Evaluate this part of the surrounding expression using the values shown here.
              instant(j, "published_at"),
              // Supply this literal value to the surrounding call or catalogue entry.
              "Tutorial",
              // Evaluate this part of the surrounding expression using the values shown here.
              j.path("user").path("name").asText(),
              // Pass false to the surrounding call or object.
              false,
              // Evaluate this part of the surrounding expression using the values shown here.
              Map.of(),
              // Pass null to the surrounding call or object.
              null
            // Close the preceding argument list.
            )
          // Close the preceding argument list.
          );
      // Close the preceding block or object.
      }
      // Fetch at most 12 story details; ignore deleted stories and entries without a source URL/time.
      // Handle the HN source type or sorting option.
      case "HN" -> {
        // Calculate or store ids for the following steps.
        var ids = external.json(url);
        // Process each entry in the following bounded collection or loop.
        for (int i = 0; i < Math.min(12, ids.size()); i++) {
          // Calculate or store j for the following steps.
          var j = external.json(
            // Supply this literal value to the surrounding call or catalogue entry.
            "https://hacker-news.firebaseio.com/v0/item/" + ids.get(i).asLong() + ".json"
          // Close the preceding argument list.
          );
          // Check the following condition before continuing.
          if (!j.path("deleted").asBoolean() && j.has("url") && j.has("time")) out.add(
            // Evaluate this part of the surrounding expression using the values shown here.
            new Raw(
              // Evaluate this part of the surrounding expression using the values shown here.
              j.path("title").asText(),
              // Evaluate this part of the surrounding expression using the values shown here.
              j.path("text").asText(""),
              // Evaluate this part of the surrounding expression using the values shown here.
              j.path("url").asText(),
              // Evaluate this part of the surrounding expression using the values shown here.
              Instant.ofEpochSecond(j.path("time").asLong()),
              // Supply this literal value to the surrounding call or catalogue entry.
              "News",
              // Evaluate this part of the surrounding expression using the values shown here.
              j.path("by").asText(),
              // Pass false to the surrounding call or object.
              false,
              // Evaluate this part of the surrounding expression using the values shown here.
              Map.of(),
              // Pass null to the surrounding call or object.
              null
            // Close the preceding argument list.
            )
          // Close the preceding argument list.
          );
        // Close the preceding block or object.
        }
      // Close the preceding block or object.
      }
      // Repository search metadata is a snapshot of stars/forks/language and the genuine updated_at.
      // Handle the GITHUB source type or sorting option.
      case "GITHUB" -> {
        // Process each entry in the following bounded collection or loop.
        for (var j : external.json(url).path("items")) {
          // Calculate or store date for the following steps.
          Instant date = instant(j, "updated_at");
          // Calculate or store repo for the following steps.
          var repo = new HashMap<String, Object>();
          // Evaluate this part of the surrounding expression using the values shown here.
          repo.put("full_name", j.path("full_name").asText());
          // Evaluate this part of the surrounding expression using the values shown here.
          repo.put("language", j.path("language").asText(""));
          // Evaluate this part of the surrounding expression using the values shown here.
          repo.put("stars", j.path("stargazers_count").asLong());
          // Evaluate this part of the surrounding expression using the values shown here.
          repo.put("forks", j.path("forks_count").asLong());
          // Evaluate this part of the surrounding expression using the values shown here.
          repo.put("updated_at", date);
          // Evaluate this part of the surrounding expression using the values shown here.
          out.add(
            // Evaluate this part of the surrounding expression using the values shown here.
            new Raw(
              // Evaluate this part of the surrounding expression using the values shown here.
              j.path("full_name").asText(),
              // Evaluate this part of the surrounding expression using the values shown here.
              j.path("description").asText(""),
              // Evaluate this part of the surrounding expression using the values shown here.
              j.path("html_url").asText(),
              // Pass date to the surrounding call or object.
              date,
              // Supply this literal value to the surrounding call or catalogue entry.
              "GitHub Project",
              // Evaluate this part of the surrounding expression using the values shown here.
              j.path("owner").path("login").asText(),
              // Pass false to the surrounding call or object.
              false,
              // Pass repo to the surrounding call or object.
              repo,
              // Pass null to the surrounding call or object.
              null
            // Close the preceding argument list.
            )
          // Close the preceding argument list.
          );
        // Close the preceding block or object.
        }
      // Close the preceding block or object.
      }
      // Ignore draft releases; only non-prereleases are marked important.
      // Handle the RELEASE source type or sorting option.
      case "RELEASE" -> {
        // Process each entry in the following bounded collection or loop.
        for (var j : external.json(url)) {
          // Check the following condition before continuing.
          if (j.path("draft").asBoolean()) continue;
          // Evaluate this part of the surrounding expression using the values shown here.
          out.add(
            // Evaluate this part of the surrounding expression using the values shown here.
            new Raw(
              // Evaluate this part of the surrounding expression using the values shown here.
              j.path("name").asText(j.path("tag_name").asText()),
              // Evaluate this part of the surrounding expression using the values shown here.
              j.path("body").asText(""),
              // Evaluate this part of the surrounding expression using the values shown here.
              j.path("html_url").asText(),
              // Evaluate this part of the surrounding expression using the values shown here.
              instant(j, "published_at"),
              // Supply this literal value to the surrounding call or catalogue entry.
              "Release",
              // Evaluate this part of the surrounding expression using the values shown here.
              j.path("author").path("login").asText(),
              // Evaluate this part of the surrounding expression using the values shown here.
              !j.path("prerelease").asBoolean(),
              // Evaluate this part of the surrounding expression using the values shown here.
              Map.of(),
              // Evaluate this part of the surrounding expression using the values shown here.
              j.path("tag_name").asText()
            // Close the preceding argument list.
            )
          // Close the preceding argument list.
          );
        // Close the preceding block or object.
        }
      // Close the preceding block or object.
      }
      // Currently queries Spring Security core in Maven, not a full dependency scanner.
      // Handle the OSV source type or sorting option.
      case "OSV" -> {
        // Calculate or store response for the following steps.
        var response = external.post(
          // Pass url to the surrounding call or object.
          url,
          // Evaluate this part of the surrounding expression using the values shown here.
          Map.of(
            // Supply this literal value to the surrounding call or catalogue entry.
            "package",
            // Evaluate this part of the surrounding expression using the values shown here.
            Map.of(
              // Supply this literal value to the surrounding call or catalogue entry.
              "name",
              // Supply this literal value to the surrounding call or catalogue entry.
              "org.springframework.security:spring-security-core",
              // Supply this literal value to the surrounding call or catalogue entry.
              "ecosystem",
              // Supply this literal value to the surrounding call or catalogue entry.
              "Maven"
            // Close the preceding argument list.
            )
          // Close the preceding argument list.
          )
        // Close the preceding argument list.
        );
        // Process each entry in the following bounded collection or loop.
        for (var j : response.path("vulns")) {
          // Calculate or store original for the following steps.
          String original = "https://osv.dev/vulnerability/" + j.path("id").asText();
          // Evaluate this part of the surrounding expression using the values shown here.
          out.add(
            // Evaluate this part of the surrounding expression using the values shown here.
            new Raw(
              // Evaluate this part of the surrounding expression using the values shown here.
              j.path("summary").asText(j.path("id").asText()),
              // Evaluate this part of the surrounding expression using the values shown here.
              j.path("details").asText(),
              // Pass original to the surrounding call or object.
              original,
              // Evaluate this part of the surrounding expression using the values shown here.
              instant(j, "published"),
              // Supply this literal value to the surrounding call or catalogue entry.
              "Security",
              // Pass null to the surrounding call or object.
              null,
              // Pass true to the surrounding call or object.
              true,
              // Evaluate this part of the surrounding expression using the values shown here.
              Map.of(),
              // Pass null to the surrounding call or object.
              null
            // Close the preceding argument list.
            )
          // Close the preceding argument list.
          );
        // Close the preceding block or object.
        }
      // Close the preceding block or object.
      }
      // Handle values not covered by the preceding cases.
      default -> throw new IllegalArgumentException("Unsupported source type");
    // Close the preceding block or object.
    }
    // Return the computed result to the caller.
    return out;
  // Close the preceding block or object.
  }

  // Missing/malformed source timestamps become null; persist skips them rather than guessing.
  // Evaluate this part of the surrounding expression using the values shown here.
  static Instant instant(JsonNode j, String key) {
    // Start work whose failures are handled by the following catch block.
    try {
      // Return the computed result to the caller.
      return Instant.parse(j.path(key).asText());
    // Handle a failure from the preceding operation without pretending it succeeded.
    } catch (Exception ignored) {
      // Return the computed result to the caller.
      return null;
    // Close the preceding block or object.
    }
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
