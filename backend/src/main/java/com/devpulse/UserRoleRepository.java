package com.devpulse;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface UserRoleRepository extends JpaRepository<UserRoleEntity, UserRoleEntity.Id> {

  /** Always assigns the least-privilege USER role; admin grants remain DBA-only. */
  @Transactional
  @Modifying
  @Query(
      value = "INSERT INTO user_roles(user_id, role) VALUES (:userId, 'USER')",
      nativeQuery = true)
  void assignUserRole(@Param("userId") UUID userId);

  @Query("SELECT ur.id.role FROM UserRoleEntity ur WHERE ur.id.userId = :userId")
  List<String> findRolesByUserId(@Param("userId") UUID userId);
}
