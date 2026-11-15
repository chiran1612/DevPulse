// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import java.util.UUID for use in this class.
import java.util.UUID;
// Import org.springframework.data.jpa.repository.JpaRepository for use in this class.
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Spring Data implements CRUD from this interface at runtime; no handwritten implementation
 * is required. UUID is the primary-key type. The derived existence query checks either
 * canonical URL or fingerprint, while the importer also relies on SQL conflict protection.
 */
// Define the ContentRepository contract without adding runtime behavior.
public interface ContentRepository extends JpaRepository<ContentEntity, UUID> {
  // Calculate or store exists by canonical url or fingerprint for the following steps.
  boolean existsByCanonicalUrlOrFingerprint(String canonicalUrl, String fingerprint);
// Close the preceding block or object.
}
