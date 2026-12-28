package com.devpulse;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "source_sync_history")
public class SourceSyncHistoryEntity {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  public Long id;

  @Column(name = "source_id")
  public Long sourceId;

  @Column(name = "started_at", nullable = false)
  public Instant startedAt;

  @Column(name = "finished_at")
  public Instant finishedAt;

  @Column(nullable = false, length = 20)
  public String status;

  @Column(nullable = false)
  public int fetched;

  @Column(nullable = false)
  public int inserted;

  @Column(name = "error_code", length = 100)
  public String errorCode;

  protected SourceSyncHistoryEntity() {}

  public SourceSyncHistoryEntity(Long sourceId, String status) {
    this.sourceId = sourceId;
    this.startedAt = Instant.now();
    this.status = status;
  }
}
