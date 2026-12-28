package com.devpulse;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface ContentSourceRepository extends JpaRepository<ContentSourceEntity, Long> {

  List<ContentSourceEntity> findAllByOrderByIdAsc();

  List<ContentSourceEntity> findByEnabledTrueOrderByIdAsc();

  Optional<ContentSourceEntity> findByIdAndEnabledTrue(Long id);

  Optional<ContentSourceEntity> findByName(String name);

  @Transactional
  @Modifying(flushAutomatically = true, clearAutomatically = true)
  @Query("UPDATE ContentSourceEntity s SET s.enabled = :enabled WHERE s.id = :id")
  int updateEnabled(@Param("id") Long id, @Param("enabled") boolean enabled);

  @Transactional
  @Modifying(flushAutomatically = true, clearAutomatically = true)
  @Query(value = "UPDATE content_sources SET last_synced_at = now() WHERE id = :id", nativeQuery = true)
  void markSynced(@Param("id") Long id);
}
