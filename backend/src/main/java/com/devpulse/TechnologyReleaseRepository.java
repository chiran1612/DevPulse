package com.devpulse;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TechnologyReleaseRepository extends JpaRepository<TechnologyReleaseEntity, UUID> {}
