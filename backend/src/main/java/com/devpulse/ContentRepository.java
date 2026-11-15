package com.devpulse;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;
public interface ContentRepository extends JpaRepository<ContentEntity,UUID> { boolean existsByCanonicalUrlOrFingerprint(String canonicalUrl,String fingerprint); }
