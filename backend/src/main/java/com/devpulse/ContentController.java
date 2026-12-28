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

import jakarta.servlet.http.HttpServletResponse;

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
  private final ArticleAnalysisService analysisService;

  // Define this method and its inputs for the following operation.
  public ContentController(ContentService service, ArticleAnalysisService analysisService) {
    // Store the injected service dependency or setting on this instance.
    this.service = service;
    this.analysisService = analysisService;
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
  // Continue the operation on ContentService using the shown method or property.
  ContentService.Page feed(
    // Continue the surrounding expression with `Authentication a,`.
    Authentication a,
    // Continue the operation on jakarta using the shown method or property.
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
  // Continue the surrounding expression with `) {`.
  ) {
    // Calculate or store path for the following steps.
    String path = req.getRequestURI();
    // Continue the operation on category = path using the shown method or property.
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
      // Continue the operation on (UUID) a using the shown method or property.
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
      // Continue the operation on path using the shown method or property.
      path.endsWith("/saved"),
      // Continue the operation on path using the shown method or property.
      path.endsWith("/history"),
      // Pass since to the surrounding call or object.
      since
    // Close the preceding argument list.
    );
  // Close the preceding block or object.
  }

  // Map GET requests /content/{id}.
  @GetMapping("/content/{id}")
  // Continue the operation on ContentService using the shown method or property.
  ContentService.Item detail(Authentication a, @PathVariable UUID id) {
    // Return the result delegated to the business service to the caller.
    return service.detail((UUID) a.getPrincipal(), id);
  // Close the preceding block or object.
  }

  // POST /api/v1/content/{id}/analysis: the URL identifies the article, and Spring Security
  // supplies the reader's UUID from the authenticated session.
 @PostMapping("/content/{id}/analysis")
ArticleAnalysis analyse(
    Authentication auth,
    @PathVariable UUID id,
    // The gateway can assign a tracking ID if the caller has none.
    @RequestHeader(value = ArticleAnalysisService.RUN_ID_HEADER,
                   required = false) String runId,
    HttpServletResponse response
) {
    UUID userId = (UUID) auth.getPrincipal();

    return analysisService.analyse(
        userId,
        id,
        runId,
        // The service calls this function with the tracking ID even if generation fails.
        resultId -> response.setHeader(ArticleAnalysisService.RUN_ID_HEADER, resultId)
    );
}
  // Map POST requests /content/{id}/save.
  @PostMapping("/content/{id}/save")
  // Continue the surrounding expression with `void save(Authentication a, @PathVariable UUID id) {`.
  void save(Authentication a, @PathVariable UUID id) {
    // Continue the operation on service using the shown method or property.
    service.save((UUID) a.getPrincipal(), id);
  // Close the preceding block or object.
  }

  // Map DELETE requests /content/{id}/save.
  @DeleteMapping("/content/{id}/save")
  // Continue the surrounding expression with `void unsave(Authentication a, @PathVariable UUID id) {`.
  void unsave(Authentication a, @PathVariable UUID id) {
    // Continue the operation on service using the shown method or property.
    service.unsave((UUID) a.getPrincipal(), id);
  // Close the preceding block or object.
  }

  // Map POST requests /content/{id}/view.
  @PostMapping("/content/{id}/view")
  // Continue the surrounding expression with `void viewed(Authentication a, @PathVariable UUID id) {`.
  void viewed(Authentication a, @PathVariable UUID id) {
    // Continue the operation on service using the shown method or property.
    service.viewed((UUID) a.getPrincipal(), id);
  // Close the preceding block or object.
  }

  // Map GET requests /saved/ids.
  @GetMapping("/saved/ids")
  // Continue the surrounding expression with `List<UUID> saved(Authentication a) {`.
  List<UUID> saved(Authentication a) {
    // Return the result delegated to the business service to the caller.
    return service.savedIds((UUID) a.getPrincipal());
  // Close the preceding block or object.
  }

  // Map GET requests /history/ids.
  @GetMapping("/history/ids")
  // Continue the surrounding expression with `List<UUID> history(Authentication a) {`.
  List<UUID> history(Authentication a) {
    // Return the result delegated to the business service to the caller.
    return service.historyIds((UUID) a.getPrincipal());
  // Close the preceding block or object.
  }

  // Map GET requests /notifications.
  @GetMapping("/notifications")
  // Continue the surrounding expression with `List<Object> notifications() {`.
  List<Object> notifications() {
    // Return the computed result to the caller.
    return List.of();
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
