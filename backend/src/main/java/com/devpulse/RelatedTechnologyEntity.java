package com.devpulse;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.util.Objects;

@Entity
@Table(name = "related_technologies")
public class RelatedTechnologyEntity {

  @Embeddable
  public static class Id implements Serializable {
    @Column(name = "technology_id", nullable = false)
    public Long technologyId;

    @Column(name = "related_id", nullable = false)
    public Long relatedId;

    protected Id() {}

    public Id(Long technologyId, Long relatedId) {
      this.technologyId = technologyId;
      this.relatedId = relatedId;
    }

    @Override
    public boolean equals(Object o) {
      if (this == o) return true;
      if (!(o instanceof Id other)) return false;
      return Objects.equals(technologyId, other.technologyId)
          && Objects.equals(relatedId, other.relatedId);
    }

    @Override
    public int hashCode() {
      return Objects.hash(technologyId, relatedId);
    }
  }

  @EmbeddedId
  public Id id;

  protected RelatedTechnologyEntity() {}
}
