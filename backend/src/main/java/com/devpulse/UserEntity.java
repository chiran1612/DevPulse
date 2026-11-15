package com.devpulse;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

/**
 * JPA mapping for account identity and the stored password hash. Roles/preferences live
 * in separate tables, not this entity. Do not expose this object directly as JSON:
 * AuthService.me explicitly selects safe fields and omits passwordHash.
 */
@Entity
@Table(name = "users")
public class UserEntity {

  @Id
  public UUID id;

  @Column(nullable = false, unique = true)
  public String email;

  @Column(name = "password_hash", nullable = false)
  public String passwordHash;

  @Column(name = "created_at", nullable = false)
  public Instant createdAt;

  protected UserEntity() {}

  public UserEntity(String email, String hash) {
    id = UUID.randomUUID();
    this.email = email;
    passwordHash = hash;
    createdAt = Instant.now();
  }
}
