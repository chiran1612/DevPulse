package com.devpulse;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "user_read_history")
public class UserReadHistoryEntity {

  @EmbeddedId
  public UserContentId id;

  @Column(name = "viewed_at", nullable = false)
  public Instant viewedAt;

  protected UserReadHistoryEntity() {}

  public UserReadHistoryEntity(UUID userId, UUID contentId) {
    this.id = new UserContentId(userId, contentId);
    this.viewedAt = Instant.now();
  }
}
