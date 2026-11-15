// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import java.time.Instant for use in this class.
import java.time.Instant;
// Import java.util.* for use in this class.
import java.util.*;
// Import org.springframework.security.core.Authentication for use in this class.
import org.springframework.security.core.Authentication;
// Import org.springframework.web.bind.annotation.* for use in this class.
import org.springframework.web.bind.annotation.*;

/**
 * Read/write API for feed, search, saved items, history, and content details.
 * Spring Security supplies the principal UUID; clients never choose the owner of a bookmark.
 * Multiple list URLs share a service, with the request path selecting category/owner filters.
 */
// Expose method results as JSON HTTP responses.
@RestController
// Set the shared URL prefix /api/v1.
@RequestMapping("/api/v1")
// Define ContentController and its dependencies and operations.
public class ContentController {

  // Keep this dependency or setting fixed for the lifetime of the service.
  private final ContentService service;

  // Define this method and its inputs for the following operation.
  public ContentController(ContentService service) {
    // Store the injected service dependency or setting on this instance.
    this.service = service;
  // Close the preceding block or object.
  }

  // Map GET requests for the paths listed below.
  @GetMapping({
    // Supply this literal value to the surrounding call or catalogue entry.
    "/feed",
    // Supply this literal value to the surrounding call or catalogue entry.
    "/search",
    // Supply this literal value to the surrounding call or catalogue entry.
    "/saved",
    // Supply this literal value to the surrounding call or catalogue entry.
    "/history",
    // Supply this literal value to the surrounding call or catalogue entry.
    "/github/repositories",
    // Supply this literal value to the surrounding call or catalogue entry.
    "/releases",
    // Supply this literal value to the surrounding call or catalogue entry.
    "/security",
  // Close the preceding block or object.
  })
  // Evaluate this part of the surrounding expression using the values shown here.
  ContentService.Page feed(
    // Evaluate this part of the surrounding expression using the values shown here.
    Authentication a,
    // Evaluate this part of the surrounding expression using the values shown here.
    jakarta.servlet.http.HttpServletRequest req,
    // Validate or bind the following value using RequestParam.
    @RequestParam(defaultValue = "") String search,
    // Validate or bind the following value using RequestParam.
    @RequestParam(required = false) String category,
    // Validate or bind the following value using RequestParam.
    @RequestParam(required = false) String source,
    // Validate or bind the following value using RequestParam.
    @RequestParam(defaultValue = "false") boolean important,
    // Validate or bind the following value using RequestParam.
    @RequestParam(defaultValue = "relevant") String sort,
    // Validate or bind the following value using RequestParam.
    @RequestParam(defaultValue = "0") int page,
    // Validate or bind the following value using RequestParam.
    @RequestParam(defaultValue = "20") int size,
    // Validate or bind the following value using RequestParam.
    @RequestParam(required = false) Instant since
  // Evaluate this part of the surrounding expression using the values shown here.
  ) {
    // Calculate or store path for the following steps.
    String path = req.getRequestURI();
    // Evaluate this part of the surrounding expression using the values shown here.
    category = path.endsWith("/releases")
      // Use this value when the preceding condition is true.
      ? "Release"
      // Use this value when the preceding condition is false.
      : path.endsWith("/security")
        // Use this value when the preceding condition is true.
        ? "Security"
        // Use this value when the preceding condition is false.
        : path.endsWith("/github/repositories")
          // Use this value when the preceding condition is true.
          ? "GitHub Project"
          // Use this value when the preceding condition is false.
          : category;
    // Return the result delegated to the business service to the caller.
    return service.feed(
      // Evaluate this part of the surrounding expression using the values shown here.
      (UUID) a.getPrincipal(),
      // Pass search to the surrounding call or object.
      search,
      // Pass category to the surrounding call or object.
      category,
      // Pass source to the surrounding call or object.
      source,
      // Pass important to the surrounding call or object.
      important,
      // Pass sort to the surrounding call or object.
      sort,
      // Pass page to the surrounding call or object.
      page,
      // Pass size to the surrounding call or object.
      size,
      // Evaluate this part of the surrounding expression using the values shown here.
      path.endsWith("/saved"),
      // Evaluate this part of the surrounding expression using the values shown here.
      path.endsWith("/history"),
      // Pass since to the surrounding call or object.
      since
    // Close the preceding argument list.
    );
  // Close the preceding block or object.
  }

  // Map GET requests /content/{id}.
  @GetMapping("/content/{id}")
  // Evaluate this part of the surrounding expression using the values shown here.
  ContentService.Item detail(Authentication a, @PathVariable UUID id) {
    // Return the result delegated to the business service to the caller.
    return service.detail((UUID) a.getPrincipal(), id);
  // Close the preceding block or object.
  }

  // Map POST requests /content/{id}/save.
  @PostMapping("/content/{id}/save")
  // Evaluate this part of the surrounding expression using the values shown here.
  void save(Authentication a, @PathVariable UUID id) {
    // Evaluate this part of the surrounding expression using the values shown here.
    service.save((UUID) a.getPrincipal(), id);
  // Close the preceding block or object.
  }

  // Map DELETE requests /content/{id}/save.
  @DeleteMapping("/content/{id}/save")
  // Evaluate this part of the surrounding expression using the values shown here.
  void unsave(Authentication a, @PathVariable UUID id) {
    // Evaluate this part of the surrounding expression using the values shown here.
    service.unsave((UUID) a.getPrincipal(), id);
  // Close the preceding block or object.
  }

  // Map POST requests /content/{id}/view.
  @PostMapping("/content/{id}/view")
  // Evaluate this part of the surrounding expression using the values shown here.
  void viewed(Authentication a, @PathVariable UUID id) {
    // Evaluate this part of the surrounding expression using the values shown here.
    service.viewed((UUID) a.getPrincipal(), id);
  // Close the preceding block or object.
  }

  // Map GET requests /saved/ids.
  @GetMapping("/saved/ids")
  // Evaluate this part of the surrounding expression using the values shown here.
  List<UUID> saved(Authentication a) {
    // Return the result delegated to the business service to the caller.
    return service.savedIds((UUID) a.getPrincipal());
  // Close the preceding block or object.
  }

  // Map GET requests /history/ids.
  @GetMapping("/history/ids")
  // Evaluate this part of the surrounding expression using the values shown here.
  List<UUID> history(Authentication a) {
    // Return the result delegated to the business service to the caller.
    return service.historyIds((UUID) a.getPrincipal());
  // Close the preceding block or object.
  }

  // Map GET requests /notifications.
  @GetMapping("/notifications")
  // Evaluate this part of the surrounding expression using the values shown here.
  List<Object> notifications() {
    // Return the computed result to the caller.
    return List.of();
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
