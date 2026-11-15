// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import java.util.* for use in this class.
import java.util.*;
// Import org.springframework.data.jpa.repository.JpaRepository for use in this class.
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Spring Data supplies the implementation and standard UUID-keyed CRUD. The derived
 * findByEmail method supports normalized-email registration/login and password recovery.
 * Optional forces callers to handle an account that does not exist.
 */
// Define the UserRepository contract without adding runtime behavior.
public interface UserRepository extends JpaRepository<UserEntity, UUID> {
  // Evaluate this part of the surrounding expression using the values shown here.
  Optional<UserEntity> findByEmail(String email);
// Close the preceding block or object.
}
