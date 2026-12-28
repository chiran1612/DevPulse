package com.devpulse;

import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Administrative HTTP endpoints. SecurityConfig requires ADMIN before these methods run.
 * Delegates source management and sync history reads to IngestionService so controllers
 * stay free of direct database access. No endpoint lets a caller assign themselves a role.
 */
@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {

  record Enabled(boolean enabled) {}

  private final IngestionService ingestion;

  public AdminController(IngestionService ingestion) {
    this.ingestion = ingestion;
  }

  @GetMapping("/sources")
  List<Map<String, Object>> sources() {
    return ingestion.sources();
  }

  @PutMapping("/sources/{id}")
  void enabled(@PathVariable Long id, @RequestBody Enabled enabled) {
    ingestion.setSourceEnabled(id, enabled.enabled());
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
    return ingestion.syncHistory();
  }
}
