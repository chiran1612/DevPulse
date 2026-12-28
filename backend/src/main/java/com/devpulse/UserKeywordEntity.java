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
@Table(name = "user_keywords")
public class UserKeywordEntity {

  @Embeddable
  public static class Id implements Serializable {
    @Column(name = "user_id", nullable = false)
    public UUID userId;

    @Column(name = "keyword", nullable = false, length = 100)
    public String keyword;

    protected Id() {}

    public Id(UUID userId, String keyword) {
      this.userId = userId;
      this.keyword = keyword;
    }

    @Override
    public boolean equals(Object o) {
      if (this == o) return true;
      if (!(o instanceof Id other)) return false;
      return Objects.equals(userId, other.userId) && Objects.equals(keyword, other.keyword);
    }

    @Override
    public int hashCode() {
      return Objects.hash(userId, keyword);
    }
  }

  @EmbeddedId
  public Id id;

  protected UserKeywordEntity() {}

  public UserKeywordEntity(UUID userId, String keyword) {
    this.id = new Id(userId, keyword);
  }
}
