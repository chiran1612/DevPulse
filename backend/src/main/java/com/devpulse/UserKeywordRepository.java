package com.devpulse;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface UserKeywordRepository extends JpaRepository<UserKeywordEntity, UserKeywordEntity.Id> {

  @Query("SELECT k.id.keyword FROM UserKeywordEntity k WHERE k.id.userId = :userId")
  List<String> findKeywordsByUserId(@Param("userId") UUID userId);

  @Transactional
  @Modifying
  @Query("DELETE FROM UserKeywordEntity k WHERE k.id.userId = :userId")
  void deleteByUserId(@Param("userId") UUID userId);
}
