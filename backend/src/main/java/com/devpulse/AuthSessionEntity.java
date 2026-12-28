package com.devpulse;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "auth_sessions")
public class AuthSessionEntity {

  @Id
  public UUID id;

  @Column(name = "user_id", nullable = false)
  public UUID userId;

  @Column(name = "expires_at", nullable = false)
  public Instant expiresAt;

  protected AuthSessionEntity() {}

  public AuthSessionEntity(UUID id, UUID userId, Instant expiresAt) {
    this.id = id;
    this.userId = userId;
    this.expiresAt = expiresAt;
  }
}
