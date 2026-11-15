// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import jakarta.validation.Valid for use in this class.
import jakarta.validation.Valid;
// Import java.util.* for use in this class.
import java.util.*;
// Import org.springframework.security.core.Authentication for use in this class.
import org.springframework.security.core.Authentication;
// Import org.springframework.web.bind.annotation.* for use in this class.
import org.springframework.web.bind.annotation.*;

/**
 * Validates preference request DTOs and delegates reads/writes for the authenticated
 * principal. The technology catalogue comes from persisted metadata; preference updates
 * do not accept another user's ID or any account role.
 */
// Expose method results as JSON HTTP responses.
@RestController
// Set the shared URL prefix /api/v1.
@RequestMapping("/api/v1")
// Define PreferenceController and its dependencies and operations.
public class PreferenceController {

  // Keep this dependency or setting fixed for the lifetime of the service.
  private final PreferenceService service;

  // Define this method and its inputs for the following operation.
  public PreferenceController(PreferenceService service) {
    // Store the injected service dependency or setting on this instance.
    this.service = service;
  // Close the preceding block or object.
  }

  // Map GET requests /technologies.
  @GetMapping("/technologies")
  // Continue the surrounding expression with `List<Map<String, Object>> technologies() {`.
  List<Map<String, Object>> technologies() {
    // Return the result delegated to the business service to the caller.
    return service.technologies();
  // Close the preceding block or object.
  }

  // Map GET requests /preferences.
  @GetMapping("/preferences")
  // Continue the operation on PreferenceService using the shown method or property.
  PreferenceService.Preferences get(Authentication a) {
    // Return the result delegated to the business service to the caller.
    return service.get((UUID) a.getPrincipal());
  // Close the preceding block or object.
  }

  // Map PUT requests /preferences.
  @PutMapping("/preferences")
  // Continue the operation on PreferenceService using the shown method or property.
  PreferenceService.Preferences put(
    // Continue the surrounding expression with `Authentication a,`.
    Authentication a,
    // Validate or bind the following value using Valid.
    @Valid @RequestBody PreferenceService.Preferences p
  // Continue the surrounding expression with `) {`.
  ) {
    // Continue the operation on service using the shown method or property.
    service.put((UUID) a.getPrincipal(), p);
    // Return the result delegated to the business service to the caller.
    return service.get((UUID) a.getPrincipal());
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
