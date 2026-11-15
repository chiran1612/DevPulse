// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import java.util.* for use in this class.
import java.util.*;
// Import org.springframework.jdbc.core.JdbcTemplate for use in this class.
import org.springframework.jdbc.core.JdbcTemplate;
// Import org.springframework.web.bind.annotation.* for use in this class.
import org.springframework.web.bind.annotation.*;

/**
 * Administrative HTTP endpoints. SecurityConfig requires ADMIN before these methods run.
 * Reads source configuration and sync history; ingestion does the actual remote fetching.
 * No endpoint here lets a caller assign themselves a role.
 */
// Expose method results as JSON HTTP responses.
@RestController
// Set the shared URL prefix /api/v1/admin.
@RequestMapping("/api/v1/admin")
// Define AdminController and its dependencies and operations.
public class AdminController {

  // Define an immutable Enabled value that carries data between layers.
  record Enabled(boolean enabled) {}

  // Keep this dependency or setting fixed for the lifetime of the service.
  private final JdbcTemplate db;
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final IngestionService ingestion;

  // Define this method and its inputs for the following operation.
  public AdminController(JdbcTemplate db, IngestionService ingestion) {
    // Store the injected db dependency or setting on this instance.
    this.db = db;
    // Store the injected ingestion dependency or setting on this instance.
    this.ingestion = ingestion;
  // Close the preceding block or object.
  }

  // Map GET requests /sources.
  @GetMapping("/sources")
  // Continue the surrounding expression with `List<Map<String, Object>> sources() {`.
  List<Map<String, Object>> sources() {
    // Read content sources.
    return db.queryForList("SELECT * FROM content_sources ORDER BY id");
  // Close the preceding block or object.
  }

  // Map PUT requests /sources/{id}.
  @PutMapping("/sources/{id}")
  // Continue the surrounding expression with `void enabled(@PathVariable Long id, @RequestBody Enabled enabled) {`.
  void enabled(@PathVariable Long id, @RequestBody Enabled enabled) {
    // Check the following condition before continuing.
    if (
      // Continue the operation on db using the shown method or property.
      db.update("UPDATE content_sources SET enabled=? WHERE id=?", enabled.enabled(), id) == 0
    // Continue the operation on ) throw new ApiError using the shown method or property.
    ) throw new ApiError.Failure(
      // Pass org.springframework.http.HttpStatus.NOT_FOUND to the surrounding call or object.
      org.springframework.http.HttpStatus.NOT_FOUND,
      // Supply this literal value to the surrounding call or catalogue entry.
      "Source not found."
    // Close the preceding argument list.
    );
  // Close the preceding block or object.
  }

  // Map POST requests /sources/{id}/sync.
  @PostMapping("/sources/{id}/sync")
  // Continue the surrounding expression with `List<Map<String, Object>> sync(@PathVariable Long id) {`.
  List<Map<String, Object>> sync(@PathVariable Long id) {
    // Return the computed result to the caller.
    return ingestion.sync(id);
  // Close the preceding block or object.
  }

  // Map POST requests /sync.
  @PostMapping("/sync")
  // Continue the surrounding expression with `List<Map<String, Object>> sync() {`.
  List<Map<String, Object>> sync() {
    // Return the computed result to the caller.
    return ingestion.sync(null);
  // Close the preceding block or object.
  }

  // Map GET requests /sync-history.
  @GetMapping("/sync-history")
  // Continue the surrounding expression with `List<Map<String, Object>> history() {`.
  List<Map<String, Object>> history() {
    // Read source sync history.
    return db.queryForList("SELECT * FROM source_sync_history ORDER BY id DESC LIMIT 100");
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
