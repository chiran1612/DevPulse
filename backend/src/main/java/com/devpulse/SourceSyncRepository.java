package com.devpulse;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.stereotype.Repository;

/**
 * Parameterized JDBC repository for configured ingestion sources and synchronization run history.
 */
@Repository
public class SourceSyncRepository {

  private final DatabaseConnection db;

  public SourceSyncRepository(DatabaseConnection db) {
    this.db = db;
  }

  public List<Map<String, Object>> findAllSources() {
    return db.queryForList("SELECT * FROM content_sources ORDER BY id");
  }

  public List<Map<String, Object>> findEnabledSources() {
    return db.queryForList("SELECT * FROM content_sources WHERE enabled ORDER BY id");
  }

  public Optional<Map<String, Object>> findEnabledSourceById(Long id) {
    var rows = db.queryForList("SELECT * FROM content_sources WHERE enabled AND id=?", id);
    return rows.isEmpty() ? Optional.empty() : Optional.of(rows.getFirst());
  }

  public int setSourceEnabled(Long id, boolean enabled) {
    return db.update("UPDATE content_sources SET enabled=? WHERE id=?", enabled, id);
  }

  public void markSourceSynced(Long id) {
    db.update("UPDATE content_sources SET last_synced_at=now() WHERE id=?", id);
  }

  public Long createSyncRun(Long sourceId) {
    return db.queryForObject(
        "INSERT INTO source_sync_history(source_id,status) VALUES (?,'RUNNING') RETURNING id",
        Long.class,
        sourceId);
  }

  public void completeSyncRun(Long runId, int fetched, int inserted) {
    db.update(
        "UPDATE source_sync_history SET finished_at=now(),status='SUCCESS',fetched=?,inserted=? WHERE id=?",
        fetched,
        inserted,
        runId);
  }

  public void failSyncRun(Long runId, int fetched, int inserted, String errorCode) {
    db.update(
        "UPDATE source_sync_history SET finished_at=now(),status='FAILED',fetched=?,inserted=?,error_code=? WHERE id=?",
        fetched,
        inserted,
        errorCode,
        runId);
  }

  public List<Map<String, Object>> findRecentSyncHistory(int limit) {
    return db.queryForList(
        "SELECT * FROM source_sync_history ORDER BY id DESC LIMIT ?",
        limit);
  }
}
