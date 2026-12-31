package com.devpulse;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.security.SecureRandom;
import java.time.*;
import java.util.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@SpringBootTest
@AutoConfigureMockMvc
public class BackendIntegrationTest {
  @DynamicPropertySource
  static void properties(DynamicPropertyRegistry r) {
    byte[] bytes = new byte[64];
    new SecureRandom().nextBytes(bytes);
    r.add("app.jwt-secret", () -> Base64.getEncoder().encodeToString(bytes));
    r.add("app.ingestion-enabled", () -> false);
    r.add("app.cookie-secure", () -> false);
  }

  @Autowired
  MockMvc mvc;
  @Autowired
  AuthService auth;
  @Autowired
  UserRepository users;
  @Autowired
  UserRoleRepository userRoles;
  @Autowired
  ContentRepository contentRepo;
  @Autowired
  ContentSourceRepository contentSources;
  @Autowired
  SourceSyncHistoryRepository syncHistory;
  @Autowired
  PreferenceService preferences;
  @Autowired
  ContentService content;
  @Autowired
  ArticleAnalysisRepository articleAnalyses;
  @Autowired
  ArticleAnalysisService articleAnalysisService;
  @Autowired
  IngestionService ingestion;
  @Autowired
  PasswordEncoder encoder;
  @Autowired
  PlatformTransactionManager manager;

  @Test
  void registrationPasswordHashAndLogin() throws Exception {
    String email = "auth-" + UUID.randomUUID() + "@example.test";
    mvc.perform(post("/api/v1/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
            .content("{\"email\":\"" + email + "\",\"password\":\"test-password-123\"}"))
        .andExpect(status().isOk())
        .andExpect(cookie().httpOnly("devpulse_session", true));
    var u = users.findByEmail(email).orElseThrow();
    assertNotEquals("test-password-123", u.passwordHash);
    assertTrue(encoder.matches("test-password-123", u.passwordHash));
    assertEquals(u.id, auth.login(email, "test-password-123"));
    assertThrows(ApiError.Failure.class, () -> auth.login(email, "wrong-password"));
    assertEquals(List.of("USER"), userRoles.findRolesByUserId(u.id));
  }

  @Test
  void unauthenticatedApiAndAdminAreProtected() throws Exception {
    mvc.perform(get("/api/v1/feed")).andExpect(status().isUnauthorized());
    mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content("{}"))
        .andExpect(status().isForbidden());
  }

  @Test
  void userCannotAccessAdministrationAndLogoutRevokesSession() throws Exception {
    String email = "roles-" + UUID.randomUUID() + "@example.test";
    var registration = mvc
        .perform(post("/api/v1/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
            .content("{\"email\":\"" + email + "\",\"password\":\"test-password-123\"}"))
        .andReturn();
    var cookie = registration.getResponse().getCookie("devpulse_session");
    assertNotNull(cookie);
    mvc.perform(get("/api/v1/users/me").cookie(cookie)).andExpect(status().isOk());
    mvc.perform(get("/api/v1/admin/sources").cookie(cookie)).andExpect(status().isForbidden());
    mvc.perform(post("/api/v1/auth/logout").cookie(cookie).with(csrf())).andExpect(status().isOk());
    mvc.perform(get("/api/v1/users/me").cookie(cookie)).andExpect(status().isUnauthorized());
  }

  @Test
  void postgresDedupPreferencesSearchAndOwnerIsolation() {
    UUID a = auth.register("a-" + UUID.randomUUID() + "@example.test", "test-password-123"),
        b = auth.register("b-" + UUID.randomUUID() + "@example.test", "test-password-123");
    preferences.put(a,
        new PreferenceService.Preferences(
            List.of("Java"), List.of(), "Intermediate", "strict", List.of()));
    Long source = contentSources.findByName("DEV.to Java").orElseThrow().id;
    String suffix = UUID.randomUUID().toString();
    var raw = new IngestionService.Raw(
        "Java testing " + suffix,
        "JUnit persistence test",
        "https://example.test/" + suffix,
        Instant.now(),
        "Tutorial",
        null,
        false,
        Map.of(),
        null);
    var tx = new TransactionTemplate(manager);
    assertEquals(true, tx.execute(s -> ingestion.persist(source, "Java", raw)));
    assertEquals(false, tx.execute(s -> ingestion.persist(source, "Java", raw)));
    var page = content.feed(a, suffix, null, null, false, "relevant", 0, 20, false, false, null);
    assertEquals(1, page.items().size());
    UUID id = page.items().getFirst().id();
    assertTrue(contentRepo.findById(id).isPresent());
    content.save(a, id);
    assertEquals(List.of(id), content.savedIds(a));
    assertEquals(List.of(), content.savedIds(b));
    content.unsave(b, id);
    assertEquals(List.of(id), content.savedIds(a));
    content.unsave(a, id);
    assertEquals(List.of(), content.savedIds(a));
    content.viewed(a, id);
    assertEquals(List.of(id), content.historyIds(a));
  }

  @Test
  void savedArticleAnalysisPersistsUpsertsAndIsolatesOwners() {
    UUID a = auth.register("analysis-a-" + UUID.randomUUID() + "@example.test", "test-password-123"),
        b = auth.register("analysis-b-" + UUID.randomUUID() + "@example.test", "test-password-123");
    preferences.put(a,
        new PreferenceService.Preferences(
            List.of("Java"), List.of(), "Intermediate", "strict", List.of()));
    Long source = contentSources.findByName("DEV.to Java").orElseThrow().id;
    String suffix = UUID.randomUUID().toString();
    var raw = new IngestionService.Raw(
        "Analysis persistence " + suffix,
        "PostgreSQL JSONB round trip test",
        "https://example.test/analysis/" + suffix,
        Instant.now(),
        "Tutorial",
        null,
        false,
        Map.of(),
        null);
    var tx = new TransactionTemplate(manager);
    assertEquals(true, tx.execute(s -> ingestion.persist(source, "Java", raw)));
    var id = content.feed(a, suffix, null, null, false, "latest", 0, 20, false, false, null)
        .items().getFirst().id();

    assertTrue(articleAnalysisService.find(a, id).isEmpty());
    assertThrows(ApiError.Failure.class, () -> articleAnalysisService.find(a, UUID.randomUUID()));

    // First write succeeds; concurrent/repeat non-regenerate insert keeps the original saved row.
    assertEquals(1, articleAnalyses.insertIgnoreConflict(
        a, id, "First summary.", "[\"Java\",\"PostgreSQL\"]", "First why.", "First next."));
    assertEquals(0, articleAnalyses.insertIgnoreConflict(
        a, id, "Ignored summary.", "[\"Other\"]", "Ignored why.", "Ignored next."));

    var savedA = articleAnalysisService.find(a, id).orElseThrow();
    assertEquals("First summary.", savedA.summary());
    assertEquals(List.of("Java", "PostgreSQL"), savedA.keyConcepts());
    assertNotNull(savedA.generatedAt());
    assertTrue(articleAnalysisService.find(b, id).isEmpty());

    // Another reader's row does not overwrite reader A's saved analysis.
    assertEquals(1, articleAnalyses.upsert(
        b, id, "Reader B summary.", "[\"React\"]", "Reader B why.", "Reader B next."));
    assertEquals("First summary.", articleAnalysisService.find(a, id).orElseThrow().summary());
    assertEquals("Reader B summary.", articleAnalysisService.find(b, id).orElseThrow().summary());

    // Regenerate upsert replaces reader A's row atomically.
    assertEquals(1, articleAnalyses.upsert(
        a, id, "Updated summary.", "[\"Spring Boot\",\"JSONB\"]", "Updated why.", "Updated next."));
    var updatedA = articleAnalysisService.find(a, id).orElseThrow();
    assertEquals("Updated summary.", updatedA.summary());
    assertEquals(List.of("Spring Boot", "JSONB"), updatedA.keyConcepts());
    assertEquals("Updated why.", updatedA.whyItMatters());
    assertEquals("Updated next.", updatedA.whatToLearnNext());
    assertFalse(updatedA.generatedAt().isBefore(savedA.generatedAt()));
  }

  @Test
  void actualExternalSourcesExecuteAndFailuresAreRecorded() {
    var result = ingestion.sync(null);
    assertFalse(result.isEmpty());
    assertTrue(result.stream().allMatch(row -> List.of("SUCCESS", "FAILED").contains(row.get("status"))));
    assertTrue(contentRepo.count() > 0, "At least one genuine source must supply persistent content");
    System.out.println("INGESTION_RESULTS " + syncHistory.findRecentWithSourceName(PageRequest.of(0, 10)).stream()
        .map(h -> Map.of(
            "name", h.getName(),
            "status", h.getStatus(),
            "fetched", h.getFetched(),
            "inserted", h.getInserted(),
            "error_code", Objects.requireNonNullElse(h.getErrorCode(), "")))
        .toList());
  }
}
