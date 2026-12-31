package com.devpulse;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

/**
 * Spring Data JPA repository for per-reader saved article analyses. Uses PostgreSQL atomic
 * upserts so concurrent requests cannot create duplicate rows.
 */
public interface ArticleAnalysisRepository
    extends JpaRepository<ArticleAnalysisEntity, UserContentId> {

  @Transactional
  @Modifying(flushAutomatically = true, clearAutomatically = true)
  @Query(
      value = """
          INSERT INTO article_analyses(
            user_id, content_id, summary, key_concepts, why_it_matters, what_to_learn_next, generated_at)
          VALUES (
            :userId, :contentId, :summary, CAST(:keyConcepts AS jsonb), :whyItMatters, :whatToLearnNext, now())
          ON CONFLICT (user_id, content_id) DO NOTHING
          """,
      nativeQuery = true)
  int insertIgnoreConflict(
      @Param("userId") UUID userId,
      @Param("contentId") UUID contentId,
      @Param("summary") String summary,
      @Param("keyConcepts") String keyConcepts,
      @Param("whyItMatters") String whyItMatters,
      @Param("whatToLearnNext") String whatToLearnNext);

  @Transactional
  @Modifying(flushAutomatically = true, clearAutomatically = true)
  @Query(
      value = """
          INSERT INTO article_analyses(
            user_id, content_id, summary, key_concepts, why_it_matters, what_to_learn_next, generated_at)
          VALUES (
            :userId, :contentId, :summary, CAST(:keyConcepts AS jsonb), :whyItMatters, :whatToLearnNext, now())
          ON CONFLICT (user_id, content_id) DO UPDATE SET
            summary = EXCLUDED.summary,
            key_concepts = EXCLUDED.key_concepts,
            why_it_matters = EXCLUDED.why_it_matters,
            what_to_learn_next = EXCLUDED.what_to_learn_next,
            generated_at = now()
          """,
      nativeQuery = true)
  int upsert(
      @Param("userId") UUID userId,
      @Param("contentId") UUID contentId,
      @Param("summary") String summary,
      @Param("keyConcepts") String keyConcepts,
      @Param("whyItMatters") String whyItMatters,
      @Param("whatToLearnNext") String whatToLearnNext);
}
