package com.devpulse;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.sun.net.httpserver.HttpServer;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

public class ArticleAnalysisServiceTest {

  private HttpServer server;
  private URI endpoint;
  private ValidatorFactory validatorFactory;
  private Validator validator;
  private ObjectMapper mapper;
  private ContentService content;
  private PreferenceService preferences;

  private UUID userId;
  private UUID articleId;
  private PreferenceService.Preferences reader;
  private ContentService.Item article;

  @BeforeEach
  void setUp() throws IOException {
    server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
    server.start();
    endpoint = URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/v1/responses");

    validatorFactory = Validation.buildDefaultValidatorFactory();
    validator = validatorFactory.getValidator();
    mapper = new ObjectMapper();
    content = mock(ContentService.class);
    preferences = mock(PreferenceService.class);

    userId = UUID.randomUUID();
    articleId = UUID.randomUUID();
    reader = new PreferenceService.Preferences(
        List.of("Java", "Spring Boot"),
        List.of("Spring Boot"),
        "Beginner",
        "strict",
        List.of()
    );
    article = new ContentService.Item(
        articleId,
        "Spring Boot 4 upgrade notes",
        "Highlights key migration changes for Java services.",
        "Spring Blog",
        "https://spring.io/blog/example",
        Instant.parse("2026-01-01T00:00:00Z"),
        List.of("Java", "Spring Boot"),
        "Release",
        true,
        false,
        10.0,
        "You follow Java, Spring Boot.",
        Map.of(),
        Map.of()
    );

    when(preferences.get(userId)).thenReturn(reader);
    when(content.detail(articleId, reader)).thenReturn(article);
  }

  @AfterEach
  void tearDown() {
    server.stop(0);
    validatorFactory.close();
  }

  private ArticleAnalysisService serviceWithKey(String key) {
    return new ArticleAnalysisService(
        content,
        preferences,
        mapper,
        validator,
        HttpClient.newHttpClient(),
        endpoint,
        key
    );
  }

  private void respondWith(int status, String runId, String body) {
    server.createContext("/v1/responses", exchange -> {
      byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
      exchange.getResponseHeaders().add("Content-Type", "application/json");
      if (runId != null) {
        exchange.getResponseHeaders().add(ArticleAnalysisService.RUN_ID_HEADER, runId);
      }
      exchange.sendResponseHeaders(status, bytes.length);
      exchange.getResponseBody().write(bytes);
      exchange.close();
    });
  }

  private String envelope(String outputText) {
    return mapper.writeValueAsString(Map.of(
        "output", List.of(
            Map.of("type", "reasoning", "summary", List.of()),
            Map.of(
                "type", "message",
                "role", "assistant",
                "content", List.of(Map.of("type", "output_text", "text", outputText))
            )
        )
    ));
  }

  @Test
  void returnsValidatedAnalysisAndReusesPreferences() {
    AtomicReference<String> capturedAuth = new AtomicReference<>();
    AtomicReference<String> capturedKey = new AtomicReference<>();
    AtomicReference<String> capturedRunId = new AtomicReference<>();
    AtomicReference<String> capturedMethod = new AtomicReference<>();
    AtomicReference<String> capturedBody = new AtomicReference<>();

    String payload = envelope("""
        {
          "summary": "  Review the upgrade notes.  ",
          "keyConcepts": ["  Compatibility  ", "Spring Boot"],
          "whyItMatters": "  Your Java services may need updates.  ",
          "whatToLearnNext": "  Run tests before and after upgrading.  "
        }""");

    server.createContext("/v1/responses", exchange -> {
      capturedMethod.set(exchange.getRequestMethod());
      capturedAuth.set(exchange.getRequestHeaders().getFirst("Authorization"));
      capturedKey.set(exchange.getRequestHeaders().getFirst("Lovable-API-Key"));
      capturedRunId.set(exchange.getRequestHeaders().getFirst(ArticleAnalysisService.RUN_ID_HEADER));
      capturedBody.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
      byte[] bytes = payload.getBytes(StandardCharsets.UTF_8);
      exchange.getResponseHeaders().add("Content-Type", "application/json");
      exchange.getResponseHeaders().add(ArticleAnalysisService.RUN_ID_HEADER, "gw-run-2");
      exchange.sendResponseHeaders(200, bytes.length);
      exchange.getResponseBody().write(bytes);
      exchange.close();
    });

    AtomicReference<String> reportedRunId = new AtomicReference<>();
    var result = serviceWithKey("secret-key").analyse(
        userId,
        articleId,
        "incoming-run-1",
        reportedRunId::set
    );

    assertEquals("Review the upgrade notes.", result.summary());
    assertEquals(List.of("Compatibility", "Spring Boot"), result.keyConcepts());
    assertEquals("Your Java services may need updates.", result.whyItMatters());
    assertEquals("Run tests before and after upgrading.", result.whatToLearnNext());
    assertEquals("incoming-run-1", reportedRunId.get());

    assertEquals("POST", capturedMethod.get());
    assertEquals("Bearer secret-key", capturedAuth.get());
    assertEquals("secret-key", capturedKey.get());
    assertEquals("incoming-run-1", capturedRunId.get());

    JsonNode request = mapper.readTree(capturedBody.get());
    assertEquals("openai/gpt-6-astra", request.path("model").asText());
    assertFalse(request.path("store").asBoolean(true));
    assertTrue(request.path("instructions").asText().contains("article preview"));
    assertEquals("json_schema", request.path("text").path("format").path("type").asText());
    assertTrue(request.path("text").path("format").path("strict").asBoolean(false));

    JsonNode input = mapper.readTree(request.path("input").asText());
    assertEquals(article.title(), input.path("title").asText());
    assertEquals(article.description(), input.path("description").asText());
    assertEquals("Beginner", input.path("experience").asText());
    assertTrue(input.path("url").isMissingNode());
    assertTrue(input.path("id").isMissingNode());

    verify(preferences, times(1)).get(userId);
    verify(content, times(1)).detail(articleId, reader);
    verify(content, never()).detail(userId, articleId);
  }

  @Test
  void echoesGatewayRunIdWhenCallerDoesNotSupplyOne() {
    respondWith(200, "gw-run-99", envelope("""
        {
          "summary": "Summary.",
          "keyConcepts": ["Concept"],
          "whyItMatters": "Matters.",
          "whatToLearnNext": "Try it."
        }"""));

    AtomicReference<String> reportedRunId = new AtomicReference<>();
    serviceWithKey("secret-key").analyse(userId, articleId, null, reportedRunId::set);
    assertEquals("gw-run-99", reportedRunId.get());
  }

  @Test
  void rejectsMissingApiKeyWithoutCallingDatabaseOrGateway() {
    AtomicInteger hits = new AtomicInteger();
    server.createContext("/v1/responses", exchange -> {
      hits.incrementAndGet();
      exchange.sendResponseHeaders(500, -1);
      exchange.close();
    });

    var failure = assertThrows(
        ApiError.Failure.class,
        () -> serviceWithKey("  ").analyse(userId, articleId)
    );
    assertEquals(HttpStatus.SERVICE_UNAVAILABLE, failure.status);
    assertEquals("AI analysis is not configured on this server.", failure.getMessage());
    assertEquals(0, hits.get());
    verifyNoInteractions(content, preferences);
  }

  @ParameterizedTest
  @ValueSource(strings = {
      """
      {"summary":"Only summary.","keyConcepts":["One"],"whyItMatters":"Matters."}""",
      """
      {"summary":"   ","keyConcepts":["One"],"whyItMatters":"Matters.","whatToLearnNext":"Next."}""",
      """
      {"summary":"Ok.","keyConcepts":[],"whyItMatters":"Matters.","whatToLearnNext":"Next."}""",
      """
      {"summary":"Ok.","keyConcepts":["1","2","3","4","5","6"],"whyItMatters":"M.","whatToLearnNext":"N."}"""
  })
  void rejectsMissingOrInvalidFields(String badJson) {
    respondWith(200, "gw-bad-fields", envelope(badJson));
    AtomicReference<String> reportedRunId = new AtomicReference<>();

    var failure = assertThrows(
        ApiError.Failure.class,
        () -> serviceWithKey("secret-key").analyse(userId, articleId, null, reportedRunId::set)
    );
    assertEquals(HttpStatus.BAD_GATEWAY, failure.status);
    assertEquals("Could not analyse this article. Please try again.", failure.getMessage());
    assertEquals("gw-bad-fields", reportedRunId.get());
  }

  @Test
  void rejectsRefusalWithoutOutputText() {
    String refusal = mapper.writeValueAsString(Map.of(
        "output", List.of(Map.of(
            "type", "message",
            "role", "assistant",
            "content", List.of(Map.of("type", "refusal", "refusal", "No"))
        ))
    ));
    respondWith(200, "gw-refusal", refusal);

    var failure = assertThrows(
        ApiError.Failure.class,
        () -> serviceWithKey("secret-key").analyse(userId, articleId)
    );
    assertEquals(HttpStatus.BAD_GATEWAY, failure.status);
  }

  @Test
  void mapsRateLimitCreditsAndServerErrorsAndPreservesRunId() {
    respondWith(429, "gw-429", "{\"error\":\"rate limited\"}");
    AtomicReference<String> run429 = new AtomicReference<>();
    var rateLimit = assertThrows(
        ApiError.Failure.class,
        () -> serviceWithKey("secret-key").analyse(userId, articleId, null, run429::set)
    );
    assertEquals(HttpStatus.TOO_MANY_REQUESTS, rateLimit.status);
    assertEquals("Too many requests. Wait a moment and try again.", rateLimit.getMessage());
    assertEquals("gw-429", run429.get());

    server.removeContext("/v1/responses");
    respondWith(402, "gw-402", "{\"error\":\"credits exhausted\"}");
    AtomicReference<String> run402 = new AtomicReference<>();
    var credits = assertThrows(
        ApiError.Failure.class,
        () -> serviceWithKey("secret-key").analyse(userId, articleId, null, run402::set)
    );
    assertEquals(HttpStatus.PAYMENT_REQUIRED, credits.status);
    assertEquals("AI credits are used up for this workspace.", credits.getMessage());
    assertEquals("gw-402", run402.get());

    server.removeContext("/v1/responses");
    respondWith(500, "gw-500", "boom");
    AtomicReference<String> run500 = new AtomicReference<>();
    var serverErr = assertThrows(
        ApiError.Failure.class,
        () -> serviceWithKey("secret-key").analyse(userId, articleId, null, run500::set)
    );
    assertEquals(HttpStatus.BAD_GATEWAY, serverErr.status);
    assertEquals("Could not analyse this article. Please try again.", serverErr.getMessage());
    assertEquals("gw-500", run500.get());
  }

  @Test
  void controllerReturnsAnalysisAndEchoesRunIdOnSuccessAndFailure() throws Exception {
    var analysisService = mock(ArticleAnalysisService.class);
    var mvc = MockMvcBuilders
        .standaloneSetup(new ContentController(content, analysisService))
        .setControllerAdvice(new ApiError())
        .build();
    var auth = new UsernamePasswordAuthenticationToken(userId, null, List.of());

    when(analysisService.analyse(eq(userId), eq(articleId), eq("trace-ok"), any()))
        .thenAnswer(inv -> {
          java.util.function.Consumer<String> cb = inv.getArgument(3);
          cb.accept("trace-ok");
          return new ArticleAnalysis("Summary", List.of("Java"), "Matters", "Next");
        });

    mvc.perform(post("/api/v1/content/" + articleId + "/analysis")
            .principal(auth)
            .header(ArticleAnalysisService.RUN_ID_HEADER, "trace-ok"))
        .andExpect(status().isOk())
        .andExpect(header().string(ArticleAnalysisService.RUN_ID_HEADER, "trace-ok"))
        .andExpect(jsonPath("$.summary").value("Summary"))
        .andExpect(jsonPath("$.keyConcepts[0]").value("Java"))
        .andExpect(jsonPath("$.whyItMatters").value("Matters"))
        .andExpect(jsonPath("$.whatToLearnNext").value("Next"));

    when(analysisService.analyse(eq(userId), eq(articleId), eq(null), any()))
        .thenAnswer(inv -> {
          java.util.function.Consumer<String> cb = inv.getArgument(3);
          cb.accept("trace-429");
          throw new ApiError.Failure(
              HttpStatus.TOO_MANY_REQUESTS,
              "Too many requests. Wait a moment and try again."
          );
        });

    mvc.perform(post("/api/v1/content/" + articleId + "/analysis").principal(auth))
        .andExpect(status().isTooManyRequests())
        .andExpect(header().string(ArticleAnalysisService.RUN_ID_HEADER, "trace-429"))
        .andExpect(jsonPath("$.message").value("Too many requests. Wait a moment and try again."));
  }
}
