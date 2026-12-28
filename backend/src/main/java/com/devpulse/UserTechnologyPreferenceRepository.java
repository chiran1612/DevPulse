package com.devpulse;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface UserTechnologyPreferenceRepository
    extends JpaRepository<UserTechnologyPreferenceEntity, UserTechnologyPreferenceEntity.Id> {

  @Query("""
      SELECT t.name
      FROM TechnologyEntity t
      JOIN UserTechnologyPreferenceEntity p ON p.id.technologyId = t.id
      WHERE p.id.userId = :userId AND p.paused = false
      """)
  List<String> findSelectedNames(@Param("userId") UUID userId);

  @Query("""
      SELECT t.name
      FROM TechnologyEntity t
      JOIN UserTechnologyPreferenceEntity p ON p.id.technologyId = t.id
      WHERE p.id.userId = :userId AND p.priority = true AND p.paused = false
      """)
  List<String> findPriorityNames(@Param("userId") UUID userId);

  @Transactional
  @Modifying
  @Query("DELETE FROM UserTechnologyPreferenceEntity p WHERE p.id.userId = :userId")
  void deleteByUserId(@Param("userId") UUID userId);
}
