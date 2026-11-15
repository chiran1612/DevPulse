package com.devpulse;

import java.time.Instant;
import java.util.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/**
 * Read/write API for feed, search, saved items, history, and content details.
 * Spring Security supplies the principal UUID; clients never choose the owner of a bookmark.
 * Multiple list URLs share a service, with the request path selecting category/owner filters.
 */
@RestController
@RequestMapping("/api/v1")
public class ContentController {

  private final ContentService service;

  public ContentController(ContentService service) {
    this.service = service;
  }

  @GetMapping({
    "/feed",
    "/search",
    "/saved",
    "/history",
    "/github/repositories",
    "/releases",
    "/security",
  })
  ContentService.Page feed(
    Authentication a,
    jakarta.servlet.http.HttpServletRequest req,
    @RequestParam(defaultValue = "") String search,
    @RequestParam(required = false) String category,
    @RequestParam(required = false) String source,
    @RequestParam(defaultValue = "false") boolean important,
    @RequestParam(defaultValue = "relevant") String sort,
    @RequestParam(defaultValue = "0") int page,
    @RequestParam(defaultValue = "20") int size,
    @RequestParam(required = false) Instant since
  ) {
    String path = req.getRequestURI();
    category = path.endsWith("/releases")
      ? "Release"
      : path.endsWith("/security")
        ? "Security"
        : path.endsWith("/github/repositories")
          ? "GitHub Project"
          : category;
    return service.feed(
      (UUID) a.getPrincipal(),
      search,
      category,
      source,
      important,
      sort,
      page,
      size,
      path.endsWith("/saved"),
      path.endsWith("/history"),
      since
    );
  }

  @GetMapping("/content/{id}")
  ContentService.Item detail(Authentication a, @PathVariable UUID id) {
    return service.detail((UUID) a.getPrincipal(), id);
  }

  @PostMapping("/content/{id}/save")
  void save(Authentication a, @PathVariable UUID id) {
    service.save((UUID) a.getPrincipal(), id);
  }

  @DeleteMapping("/content/{id}/save")
  void unsave(Authentication a, @PathVariable UUID id) {
    service.unsave((UUID) a.getPrincipal(), id);
  }

  @PostMapping("/content/{id}/view")
  void viewed(Authentication a, @PathVariable UUID id) {
    service.viewed((UUID) a.getPrincipal(), id);
  }

  @GetMapping("/saved/ids")
  List<UUID> saved(Authentication a) {
    return service.savedIds((UUID) a.getPrincipal());
  }

  @GetMapping("/history/ids")
  List<UUID> history(Authentication a) {
    return service.historyIds((UUID) a.getPrincipal());
  }

  @GetMapping("/notifications")
  List<Object> notifications() {
    return List.of();
  }
}
