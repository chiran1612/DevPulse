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
@Table(name = "digest_items")
public class DigestItemEntity {

  @Embeddable
  public static class Id implements Serializable {
    @Column(name = "digest_id", nullable = false)
    public UUID digestId;

    @Column(name = "content_id", nullable = false)
    public UUID contentId;

    protected Id() {}

    public Id(UUID digestId, UUID contentId) {
      this.digestId = digestId;
      this.contentId = contentId;
    }

    @Override
    public boolean equals(Object o) {
      if (this == o) return true;
      if (!(o instanceof Id other)) return false;
      return Objects.equals(digestId, other.digestId)
          && Objects.equals(contentId, other.contentId);
    }

    @Override
    public int hashCode() {
      return Objects.hash(digestId, contentId);
    }
  }

  @EmbeddedId
  public Id id;

  @Column(nullable = false)
  public int position;

  protected DigestItemEntity() {}

  public DigestItemEntity(UUID digestId, UUID contentId, int position) {
    this.id = new Id(digestId, contentId);
    this.position = position;
  }
}
