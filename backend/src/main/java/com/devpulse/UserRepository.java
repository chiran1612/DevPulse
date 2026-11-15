package com.devpulse;

import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Spring Data supplies the implementation and standard UUID-keyed CRUD. The derived
 * findByEmail method supports normalized-email registration/login and password recovery.
 * Optional forces callers to handle an account that does not exist.
 */
public interface UserRepository extends JpaRepository<UserEntity, UUID> {
  Optional<UserEntity> findByEmail(String email);
}
