package com.devpulse;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "technology_releases")
public class TechnologyReleaseEntity {

  @Id
  @Column(name = "content_id")
  public UUID contentId;

  @Column(nullable = false, length = 120)
  public String technology;

  @Column(nullable = false, length = 255)
  public String version;

  protected TechnologyReleaseEntity() {}

  public TechnologyReleaseEntity(UUID contentId, String technology, String version) {
    this.contentId = contentId;
    this.technology = technology;
    this.version = version;
  }
}
