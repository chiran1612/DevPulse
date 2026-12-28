package com.devpulse;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "weekly_digests")
public class WeeklyDigestEntity {

  @Id
  public UUID id;

  @Column(name = "user_id")
  public UUID userId;

  @Column(name = "week_start", nullable = false)
  public LocalDate weekStart;

  @Column(name = "is_read", nullable = false)
  public boolean isRead;

  @Column(name = "generated_at", nullable = false)
  public Instant generatedAt;

  protected WeeklyDigestEntity() {}

  public WeeklyDigestEntity(UUID id, UUID userId, LocalDate weekStart) {
    this.id = id;
    this.userId = userId;
    this.weekStart = weekStart;
    this.isRead = false;
    this.generatedAt = Instant.now();
  }
}
