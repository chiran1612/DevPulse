package com.devpulse;

import java.time.Instant;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

/**
 * Spring Data JPA repository for content items. Supports derived deduplication checks,
 * dynamic Specification-based feed filtering, and PostgreSQL native upserts/updates.
 */
public interface ContentRepository
    extends JpaRepository<ContentEntity, UUID>, JpaSpecificationExecutor<ContentEntity> {

  boolean existsByCanonicalUrlOrFingerprint(String canonicalUrl, String fingerprint);

  @Transactional
  @Modifying
  @Query(
      value = """
          INSERT INTO content_items(id,title,description,canonical_url,fingerprint,source_id,published_at,category,author,important)
          VALUES (:id,:title,:description,:canonicalUrl,:fingerprint,:sourceId,:publishedAt,:category,:author,:important)
          ON CONFLICT DO NOTHING
          """,
      nativeQuery = true)
  int insertIgnoreConflict(
      @Param("id") UUID id,
      @Param("title") String title,
      @Param("description") String description,
      @Param("canonicalUrl") String canonicalUrl,
      @Param("fingerprint") String fingerprint,
      @Param("sourceId") Long sourceId,
      @Param("publishedAt") Instant publishedAt,
      @Param("category") String category,
      @Param("author") String author,
      @Param("important") boolean important);

  @Transactional
  @Modifying(flushAutomatically = true, clearAutomatically = true)
  @Query(
      value = """
          UPDATE content_items
          SET description = :description
          WHERE canonical_url = :canonicalUrl
            AND source_id = :sourceId
            AND fingerprint = :fingerprint
            AND description IS DISTINCT FROM :description
          """,
      nativeQuery = true)
  int refreshReleaseDescription(
      @Param("description") String description,
      @Param("canonicalUrl") String canonicalUrl,
      @Param("sourceId") Long sourceId,
      @Param("fingerprint") String fingerprint);
}
