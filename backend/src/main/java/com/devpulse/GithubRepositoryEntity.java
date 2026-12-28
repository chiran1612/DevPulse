package com.devpulse;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "github_repositories")
public class GithubRepositoryEntity {

  @Id
  @Column(name = "content_id")
  public UUID contentId;

  @Column(name = "full_name", nullable = false, length = 255)
  public String fullName;

  @Column(length = 100)
  public String language;

  @Column(nullable = false)
  public long stars;

  @Column(nullable = false)
  public long forks;

  @Column(name = "updated_at", nullable = false)
  public Instant updatedAt;

  protected GithubRepositoryEntity() {}

  public GithubRepositoryEntity(
      UUID contentId,
      String fullName,
      String language,
      long stars,
      long forks,
      Instant updatedAt) {
    this.contentId = contentId;
    this.fullName = fullName;
    this.language = language;
    this.stars = stars;
    this.forks = forks;
    this.updatedAt = updatedAt;
  }
}
