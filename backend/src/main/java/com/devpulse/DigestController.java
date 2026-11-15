// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import java.util.* for use in this class.
import java.util.*;
// Import org.springframework.security.core.Authentication for use in this class.
import org.springframework.security.core.Authentication;
// Import org.springframework.web.bind.annotation.* for use in this class.
import org.springframework.web.bind.annotation.*;

/**
 * Thin HTTP boundary for the current user's persisted weekly reading list.
 * DigestService creates/reuses the list; marking it read is scoped to its owner.
 */
// Expose method results as JSON HTTP responses.
@RestController
// Set the shared URL prefix /api/v1/digests.
@RequestMapping("/api/v1/digests")
// Define DigestController and its dependencies and operations.
public class DigestController {

  // Keep this dependency or setting fixed for the lifetime of the service.
  private final DigestService service;

  // Define this method and its inputs for the following operation.
  public DigestController(DigestService service) {
    // Store the injected service dependency or setting on this instance.
    this.service = service;
  // Close the preceding block or object.
  }

  // Map GET requests /weekly.
  @GetMapping("/weekly")
  // Continue the surrounding expression with `Map<String, Object> weekly(Authentication a) {`.
  Map<String, Object> weekly(Authentication a) {
    // Return the result delegated to the business service to the caller.
    return service.weekly((UUID) a.getPrincipal());
  // Close the preceding block or object.
  }

  // Map POST requests /{id}/read.
  @PostMapping("/{id}/read")
  // Continue the surrounding expression with `void read(Authentication a, @PathVariable UUID id) {`.
  void read(Authentication a, @PathVariable UUID id) {
    // Continue the operation on service using the shown method or property.
    service.read((UUID) a.getPrincipal(), id);
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
