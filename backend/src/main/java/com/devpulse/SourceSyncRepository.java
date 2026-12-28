package com.devpulse;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Repository;

/**
 * Domain repository facade for configured ingestion sources and synchronization run history,
 * backed entirely by Spring Data JPA repositories.
 */
@Repository
public class SourceSyncRepository {

  private final ContentSourceRepository contentSources;
  private final SourceSyncHistoryRepository syncHistory;

  public SourceSyncRepository(
      ContentSourceRepository contentSources, SourceSyncHistoryRepository syncHistory) {
    this.contentSources = contentSources;
    this.syncHistory = syncHistory;
  }

  public List<Map<String, Object>> findAllSources() {
    return contentSources.findAllByOrderByIdAsc().stream()
        .map(SourceSyncRepository::toSourceMap)
        .toList();
  }

  public List<Map<String, Object>> findEnabledSources() {
    return contentSources.findByEnabledTrueOrderByIdAsc().stream()
        .map(SourceSyncRepository::toSourceMap)
        .toList();
  }

  public Optional<Map<String, Object>> findEnabledSourceById(Long id) {
    return contentSources.findByIdAndEnabledTrue(id)
        .map(SourceSyncRepository::toSourceMap);
  }

  public int setSourceEnabled(Long id, boolean enabled) {
    return contentSources.updateEnabled(id, enabled);
  }

  public void markSourceSynced(Long id) {
    contentSources.markSynced(id);
  }

  public Long createSyncRun(Long sourceId) {
    return syncHistory.saveAndFlush(new SourceSyncHistoryEntity(sourceId, "RUNNING")).id;
  }

  public void completeSyncRun(Long runId, int fetched, int inserted) {
    var run = syncHistory.findById(runId).orElseThrow();
    run.finishedAt = Instant.now();
    run.status = "SUCCESS";
    run.fetched = fetched;
    run.inserted = inserted;
    syncHistory.save(run);
  }

  public void failSyncRun(Long runId, int fetched, int inserted, String errorCode) {
    var run = syncHistory.findById(runId).orElseThrow();
    run.finishedAt = Instant.now();
    run.status = "FAILED";
    run.fetched = fetched;
    run.inserted = inserted;
    run.errorCode = errorCode;
    syncHistory.save(run);
  }

  public List<Map<String, Object>> findRecentSyncHistory(int limit) {
    return syncHistory.findAllByOrderByIdDesc(PageRequest.of(0, limit)).stream()
        .map(SourceSyncRepository::toHistoryMap)
        .toList();
  }

  private static Map<String, Object> toSourceMap(ContentSourceEntity s) {
    var m = new LinkedHashMap<String, Object>();
    m.put("id", s.id);
    m.put("name", s.name);
    m.put("type", s.type);
    m.put("url", s.url);
    m.put("technology", s.technology);
    m.put("enabled", s.enabled);
    m.put("last_synced_at", s.lastSyncedAt);
    return m;
  }

  private static Map<String, Object> toHistoryMap(SourceSyncHistoryEntity h) {
    var m = new LinkedHashMap<String, Object>();
    m.put("id", h.id);
    m.put("source_id", h.sourceId);
    m.put("started_at", h.startedAt);
    m.put("finished_at", h.finishedAt);
    m.put("status", h.status);
    m.put("fetched", h.fetched);
    m.put("inserted", h.inserted);
    m.put("error_code", h.errorCode);
    return m;
  }
}
