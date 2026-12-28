package com.devpulse;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

@Embeddable
public class UserContentId implements Serializable {

  @Column(name = "user_id", nullable = false)
  public UUID userId;

  @Column(name = "content_id", nullable = false)
  public UUID contentId;

  protected UserContentId() {}

  public UserContentId(UUID userId, UUID contentId) {
    this.userId = userId;
    this.contentId = contentId;
  }

  @Override
  public boolean equals(Object o) {
    if (this == o) return true;
    if (!(o instanceof UserContentId other)) return false;
    return Objects.equals(userId, other.userId) && Objects.equals(contentId, other.contentId);
  }

  @Override
  public int hashCode() {
    return Objects.hash(userId, contentId);
  }
}
