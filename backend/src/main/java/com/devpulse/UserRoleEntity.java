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
@Table(name = "user_roles")
public class UserRoleEntity {

  @Embeddable
  public static class Id implements Serializable {
    @Column(name = "user_id", nullable = false)
    public UUID userId;

    @Column(name = "role", nullable = false, length = 30)
    public String role;

    protected Id() {}

    public Id(UUID userId, String role) {
      this.userId = userId;
      this.role = role;
    }

    @Override
    public boolean equals(Object o) {
      if (this == o) return true;
      if (!(o instanceof Id other)) return false;
      return Objects.equals(userId, other.userId) && Objects.equals(role, other.role);
    }

    @Override
    public int hashCode() {
      return Objects.hash(userId, role);
    }
  }

  @EmbeddedId
  public Id id;

  protected UserRoleEntity() {}

  public UserRoleEntity(UUID userId, String role) {
    this.id = new Id(userId, role);
  }
}
