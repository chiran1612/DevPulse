package com.devpulse;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "user_technology_preferences")
public class UserTechnologyPreferenceEntity {

  @Embeddable
  public static class Id implements Serializable {
    @Column(name = "user_id", nullable = false)
    public UUID userId;

    @Column(name = "technology_id", nullable = false)
    public Long technologyId;

    protected Id() {}

    public Id(UUID userId, Long technologyId) {
      this.userId = userId;
      this.technologyId = technologyId;
    }

    @Override
    public boolean equals(Object o) {
      if (this == o) return true;
      if (!(o instanceof Id other)) return false;
      return Objects.equals(userId, other.userId)
          && Objects.equals(technologyId, other.technologyId);
    }

    @Override
    public int hashCode() {
      return Objects.hash(userId, technologyId);
    }
  }

  @EmbeddedId
  public Id id;

  @Column(nullable = false)
  public boolean priority;

  @Column(nullable = false)
  public boolean paused;

  protected UserTechnologyPreferenceEntity() {}

  public UserTechnologyPreferenceEntity(
      UUID userId, Long technologyId, boolean priority, boolean paused) {
    this.id = new Id(userId, technologyId);
    this.priority = priority;
    this.paused = paused;
  }
}
