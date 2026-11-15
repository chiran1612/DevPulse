package com.devpulse;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Spring Data implements CRUD from this interface at runtime; no handwritten implementation
 * is required. UUID is the primary-key type. The derived existence query checks either
 * canonical URL or fingerprint, while the importer also relies on SQL conflict protection.
 */
public interface ContentRepository extends JpaRepository<ContentEntity, UUID> {
  boolean existsByCanonicalUrlOrFingerprint(String canonicalUrl, String fingerprint);
}
