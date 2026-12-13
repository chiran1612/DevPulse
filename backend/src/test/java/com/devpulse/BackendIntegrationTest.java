package com.devpulse;

import org.junit.jupiter.api.*;
import static org.junit.jupiter.api.Assertions.*;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.http.MediaType;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import java.security.SecureRandom;
import java.time.*;
import java.util.*;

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
    ContentRepository contentRepo;
    @Autowired
    PreferenceService preferences;
    @Autowired
    ContentService content;
    @Autowired
    IngestionService ingestion;
    @Autowired
    JdbcTemplate db;
    @Autowired
    PasswordEncoder encoder;
    @Autowired
    PlatformTransactionManager manager;

    @Test
    void registrationPasswordHashAndLogin() throws Exception {
        String email = "auth-" + UUID.randomUUID() + "@example.test";
        mvc.perform(post("/api/v1/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"test-password-123\"}")).andExpect(status().isOk())
                .andExpect(cookie().httpOnly("devpulse_session", true));
        var u = users.findByEmail(email).orElseThrow();
        assertNotEquals("test-password-123", u.passwordHash);
        assertTrue(encoder.matches("test-password-123", u.passwordHash));
        assertEquals(u.id, auth.login(email, "test-password-123"));
        assertThrows(ApiError.Failure.class, () -> auth.login(email, "wrong-password"));
        assertEquals(List.of("USER"),
                db.queryForList("SELECT role FROM user_roles WHERE user_id=?", String.class, u.id));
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
                new PreferenceService.Preferences(List.of("Java"), List.of(), "Intermediate", "strict", List.of()));
        Long source = db.queryForObject("SELECT id FROM content_sources WHERE name='DEV.to Java'", Long.class);
        String suffix = UUID.randomUUID().toString();
        var raw = new IngestionService.Raw("Java testing " + suffix, "JUnit persistence test",
                "https://example.test/" + suffix, Instant.now(), "Tutorial", null, false, Map.of(), null);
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
    void actualExternalSourcesExecuteAndFailuresAreRecorded() {
        var result = ingestion.sync(null);
        assertFalse(result.isEmpty());
        assertTrue(result.stream().allMatch(row -> List.of("SUCCESS", "FAILED").contains(row.get("status"))));
        assertTrue(db.queryForObject("SELECT count(*) FROM content_items", Integer.class) > 0,
                "At least one genuine source must supply persistent content");
        System.out.println("INGESTION_RESULTS " + db.queryForList(
                "SELECT s.name,h.status,h.fetched,h.inserted,h.error_code FROM source_sync_history h JOIN content_sources s ON s.id=h.source_id ORDER BY h.id DESC LIMIT 10"));
    }
}
