package com.devpulse;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "user_settings")
public class UserSettingsEntity {

  @Id
  @Column(name = "user_id")
  public UUID userId;

  @Column(nullable = false, length = 20)
  public String discovery;

  @Column(nullable = false, length = 20)
  public String experience;

  @Column(name = "updated_at", nullable = false)
  public Instant updatedAt;

  protected UserSettingsEntity() {}

  public UserSettingsEntity(UUID userId, String discovery, String experience) {
    this.userId = userId;
    this.discovery = discovery;
    this.experience = experience;
    this.updatedAt = Instant.now();
  }
}
