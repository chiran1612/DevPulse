package com.devpulse;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;

public class RulesTest {
  private final RelevanceService relevance = new RelevanceService();

  private PreferenceService.Preferences p(String mode) {
    return new PreferenceService.Preferences(
        List.of("Java", "Spring Boot"),
        List.of("Spring Boot"),
        "Intermediate",
        mode,
        List.of());
  }

  @Test
  void strictExcludesReact() {
    assertEquals(
        -1,
        relevance.score(
            List.of("React"), "React", Instant.now(), false, p("strict"), Set.of(), Instant.now()));
  }

  @Test
  void selectedSpringReleaseRanksHigherThanUnrelatedReact() {
    var now = Instant.now();
    assertTrue(
        relevance.score(List.of("Spring Boot"), "Release", now, true, p("explore"), Set.of(), now)
            > relevance.score(List.of("React"), "React", now, false, p("explore"), Set.of(), now));
  }

  @Test
  void relatedIncludesOnlyRelated() {
    var now = Instant.now();
    assertTrue(
        relevance.score(
                List.of("Spring Security"),
                "Security",
                now,
                false,
                p("related"),
                Set.of("Spring Security"),
                now)
            >= 0);
    assertEquals(
        -1,
        relevance.score(
            List.of("React"), "React", now, false, p("related"), Set.of("Spring Security"), now));
  }

  @Test
  void exploreIncludesNewTechnologies() {
    var now = Instant.now();
    assertTrue(
        relevance.score(List.of("Rust"), "Rust", now, false, p("explore"), Set.of(), now) >= 0);
  }

  @Test
  void canonicalRemovesTrackingAndFragment() {
    assertEquals(
        "https://example.com/post?x=1",
        new ContentNormalizer().canonical("https://example.com/post?utm_source=feed&x=1#top"));
  }

  @Test
  void fingerprintNormalizesMarkupAndWhitespace() {
    var n = new ContentNormalizer();
    assertEquals(n.fingerprint("JAVA", "<b>update</b>"), n.fingerprint("java", " update "));
  }

  @Test
  void taggingDoesNotMatchJavaInsideJavascript() {
    assertEquals(
        List.of("JavaScript"),
        new ContentNormalizer()
            .tags("JavaScript performance", List.of("Java", "JavaScript"), null));
  }

  @Test
  void invalidJwtRejected() {
    var jwt = new JwtService("a".repeat(64), mock(AccountRepository.class));
    assertThrows(Exception.class, () -> jwt.validate("not-a-token"));
  }

  @Test
  void paginationIsBounded() {
    var service = new ContentService(
        mock(ContentJdbcRepository.class), mock(PreferenceService.class), new RelevanceService());
    assertThrows(
        IllegalArgumentException.class,
        () -> service.feed(
            UUID.randomUUID(), "", null, null, false, "relevant", 0, 101, false, false, null));
  }
}
