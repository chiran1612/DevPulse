package com.devpulse;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "content_sources")
public class ContentSourceEntity {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  public Long id;

  @Column(nullable = false, unique = true, length = 120)
  public String name;

  @Column(nullable = false, length = 30)
  public String type;

  @Column(nullable = false, columnDefinition = "text")
  public String url;

  @Column(length = 120)
  public String technology;

  @Column(nullable = false)
  public boolean enabled;

  @Column(name = "last_synced_at")
  public Instant lastSyncedAt;

  protected ContentSourceEntity() {}
}
