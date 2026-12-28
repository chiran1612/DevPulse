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
@Table(name = "content_technology_tags")
public class ContentTechnologyTagEntity {

  @Embeddable
  public static class Id implements Serializable {
    @Column(name = "content_id", nullable = false)
    public UUID contentId;

    @Column(name = "technology_id", nullable = false)
    public Long technologyId;

    protected Id() {}

    public Id(UUID contentId, Long technologyId) {
      this.contentId = contentId;
      this.technologyId = technologyId;
    }

    @Override
    public boolean equals(Object o) {
      if (this == o) return true;
      if (!(o instanceof Id other)) return false;
      return Objects.equals(contentId, other.contentId)
          && Objects.equals(technologyId, other.technologyId);
    }

    @Override
    public int hashCode() {
      return Objects.hash(contentId, technologyId);
    }
  }

  @EmbeddedId
  public Id id;

  protected ContentTechnologyTagEntity() {}

  public ContentTechnologyTagEntity(UUID contentId, Long technologyId) {
    this.id = new Id(contentId, technologyId);
  }
}
