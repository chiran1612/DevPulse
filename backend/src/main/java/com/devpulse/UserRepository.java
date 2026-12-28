package com.devpulse;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

/**
 * Spring Data JPA repository for accounts. Standard CRUD and derived findByEmail are
 * generated at runtime; password hash updates and ID projections use JPQL.
 */
public interface UserRepository extends JpaRepository<UserEntity, UUID> {

  Optional<UserEntity> findByEmail(String email);

  @Query("SELECT u.id FROM UserEntity u")
  List<UUID> findAllIds();

  @Transactional
  @Modifying(flushAutomatically = true, clearAutomatically = true)
  @Query("UPDATE UserEntity u SET u.passwordHash = :passwordHash WHERE u.id = :userId")
  int updatePasswordHash(
      @Param("userId") UUID userId, @Param("passwordHash") String passwordHash);
}
