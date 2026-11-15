package com.devpulse;

import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

/**
 * Administrative HTTP endpoints. SecurityConfig requires ADMIN before these methods run.
 * Reads source configuration and sync history; ingestion does the actual remote fetching.
 * No endpoint here lets a caller assign themselves a role.
 */
@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {

  record Enabled(boolean enabled) {}

  private final JdbcTemplate db;
  private final IngestionService ingestion;

  public AdminController(JdbcTemplate db, IngestionService ingestion) {
    this.db = db;
    this.ingestion = ingestion;
  }

  @GetMapping("/sources")
  List<Map<String, Object>> sources() {
    return db.queryForList("SELECT * FROM content_sources ORDER BY id");
  }

  @PutMapping("/sources/{id}")
  void enabled(@PathVariable Long id, @RequestBody Enabled enabled) {
    if (
      db.update("UPDATE content_sources SET enabled=? WHERE id=?", enabled.enabled(), id) == 0
    ) throw new ApiError.Failure(
      org.springframework.http.HttpStatus.NOT_FOUND,
      "Source not found."
    );
  }

  @PostMapping("/sources/{id}/sync")
  List<Map<String, Object>> sync(@PathVariable Long id) {
    return ingestion.sync(id);
  }

  @PostMapping("/sync")
  List<Map<String, Object>> sync() {
    return ingestion.sync(null);
  }

  @GetMapping("/sync-history")
  List<Map<String, Object>> history() {
    return db.queryForList("SELECT * FROM source_sync_history ORDER BY id DESC LIMIT 100");
  }
}
