package com.devpulse;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface WeeklyDigestRepository extends JpaRepository<WeeklyDigestEntity, UUID> {

  Optional<WeeklyDigestEntity> findByUserIdAndWeekStart(UUID userId, LocalDate weekStart);

  @Transactional
  @Modifying
  @Query(
      value = "INSERT INTO weekly_digests(id, user_id, week_start) VALUES (:id, :userId, :weekStart) ON CONFLICT(user_id, week_start) DO NOTHING",
      nativeQuery = true)
  void insertIgnoreConflict(
      @Param("id") UUID id,
      @Param("userId") UUID userId,
      @Param("weekStart") LocalDate weekStart);

  @Transactional
  @Modifying(flushAutomatically = true, clearAutomatically = true)
  @Query("UPDATE WeeklyDigestEntity d SET d.isRead = true WHERE d.id = :id AND d.userId = :userId")
  int markRead(@Param("userId") UUID userId, @Param("id") UUID id);
}
