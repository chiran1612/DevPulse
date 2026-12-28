package com.devpulse;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "user_saved_content")
public class UserSavedContentEntity {

  @EmbeddedId
  public UserContentId id;

  @Column(name = "created_at", nullable = false)
  public Instant createdAt;

  protected UserSavedContentEntity() {}

  public UserSavedContentEntity(UUID userId, UUID contentId) {
    this.id = new UserContentId(userId, contentId);
    this.createdAt = Instant.now();
  }
}
