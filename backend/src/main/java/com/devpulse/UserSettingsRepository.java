package com.devpulse;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface UserSettingsRepository extends JpaRepository<UserSettingsEntity, UUID> {

  @Transactional
  @Modifying(flushAutomatically = true, clearAutomatically = true)
  @Query(
      value = "UPDATE user_settings SET discovery = :discovery, experience = :experience, updated_at = now() WHERE user_id = :userId",
      nativeQuery = true)
  int updateSettings(
      @Param("userId") UUID userId,
      @Param("discovery") String discovery,
      @Param("experience") String experience);
}
