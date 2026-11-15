package com.devpulse;

import java.util.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/**
 * Thin HTTP boundary for the current user's persisted weekly reading list.
 * DigestService creates/reuses the list; marking it read is scoped to its owner.
 */
@RestController
@RequestMapping("/api/v1/digests")
public class DigestController {

  private final DigestService service;

  public DigestController(DigestService service) {
    this.service = service;
  }

  @GetMapping("/weekly")
  Map<String, Object> weekly(Authentication a) {
    return service.weekly((UUID) a.getPrincipal());
  }

  @PostMapping("/{id}/read")
  void read(Authentication a, @PathVariable UUID id) {
    service.read((UUID) a.getPrincipal(), id);
  }
}
