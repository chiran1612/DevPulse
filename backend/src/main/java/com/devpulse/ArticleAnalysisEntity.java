package com.devpulse;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * JPA mapping for a reader's saved AI analysis of an article preview. Scoped by (user_id,
 * content_id) because why_it_matters and what_to_learn_next depend on the reader's preferences.
 */
@Entity
@Table(name = "article_analyses")
public class ArticleAnalysisEntity {

  @EmbeddedId
  public UserContentId id;

  @Column(nullable = false, length = 700)
  public String summary;

  @JdbcTypeCode(SqlTypes.JSON)
  @Column(name = "key_concepts", nullable = false, columnDefinition = "jsonb")
  public List<String> keyConcepts;

  @Column(name = "why_it_matters", nullable = false, length = 500)
  public String whyItMatters;

  @Column(name = "what_to_learn_next", nullable = false, length = 500)
  public String whatToLearnNext;

  @Column(name = "generated_at", nullable = false)
  public Instant generatedAt;

  protected ArticleAnalysisEntity() {}

  public ArticleAnalysisEntity(
      UUID userId,
      UUID contentId,
      String summary,
      List<String> keyConcepts,
      String whyItMatters,
      String whatToLearnNext,
      Instant generatedAt) {
    this.id = new UserContentId(userId, contentId);
    this.summary = summary;
    this.keyConcepts = keyConcepts;
    this.whyItMatters = whyItMatters;
    this.whatToLearnNext = whatToLearnNext;
    this.generatedAt = generatedAt;
  }
}
