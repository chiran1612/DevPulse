package com.devpulse;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import java.net.SocketTimeoutException;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.ollama.api.OllamaChatOptions;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

public class ArticleAnalysisServiceTest {

  private ValidatorFactory validatorFactory;
  private Validator validator;
  private ObjectMapper mapper;
  private ContentService content;
  private PreferenceService preferences;
  private ChatClient chatClient;
  private ChatClient.ChatClientRequestSpec requestSpec;
  private ChatClient.CallResponseSpec callSpec;
  private ArticleAnalysisService service;

  private UUID userId;
  private UUID articleId;
  private PreferenceService.Preferences reader;
  private ContentService.Item article;

  @BeforeEach
  void setUp() {
    validatorFactory = Validation.buildDefaultValidatorFactory();
    validator = validatorFactory.getValidator();
    mapper = new ObjectMapper();
    content = mock(ContentService.class);
    preferences = mock(PreferenceService.class);
    chatClient = mock(ChatClient.class);
    requestSpec = mock(ChatClient.ChatClientRequestSpec.class, RETURNS_SELF);
    callSpec = mock(ChatClient.CallResponseSpec.class);

    when(chatClient.prompt()).thenReturn(requestSpec);
    when(requestSpec.call()).thenReturn(callSpec);

    service = new ArticleAnalysisService(content, preferences, chatClient, mapper, validator);

    userId = UUID.randomUUID();
    articleId = UUID.randomUUID();
    reader = new PreferenceService.Preferences(
        List.of("Java", "Spring Boot"),
        List.of("Spring Boot"),
        "Beginner",
        "strict",
        List.of());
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
        Map.of());

    when(preferences.get(userId)).thenReturn(reader);
    when(content.detail(articleId, reader)).thenReturn(article);
  }

  @AfterEach
  void tearDown() {
    validatorFactory.close();
  }

  @Test
  void returnsValidatedAnalysisAndReusesPreferences() {
    when(callSpec.content()).thenReturn("""
        {
          "summary": "  Review the upgrade notes.  ",
          "keyConcepts": ["  Compatibility  ", "Spring Boot"],
          "whyItMatters": "  Your Java services may need updates.  ",
          "whatToLearnNext": "  Run tests before and after upgrading.  "
        }""");

    var result = service.analyse(userId, articleId);

    assertEquals("Review the upgrade notes.", result.summary());
    assertEquals(List.of("Compatibility", "Spring Boot"), result.keyConcepts());
    assertEquals("Your Java services may need updates.", result.whyItMatters());
    assertEquals("Run tests before and after upgrading.", result.whatToLearnNext());

    ArgumentCaptor<String> systemCaptor = ArgumentCaptor.forClass(String.class);
    ArgumentCaptor<String> userCaptor = ArgumentCaptor.forClass(String.class);
    ArgumentCaptor<OllamaChatOptions.Builder> optionsCaptor =
        ArgumentCaptor.forClass(OllamaChatOptions.Builder.class);
    verify(requestSpec).system(systemCaptor.capture());
    verify(requestSpec).user(userCaptor.capture());
    verify(requestSpec).options(optionsCaptor.capture());

    assertTrue(systemCaptor.getValue().contains("article preview"));
    assertEquals(
        ArticleAnalysisService.RESPONSE_JSON_SCHEMA,
        optionsCaptor.getValue().build().getFormat());

    JsonNode input = mapper.readTree(userCaptor.getValue());
    assertEquals(article.title(), input.path("title").asString());
    assertEquals(article.description(), input.path("description").asString());
    assertEquals("Beginner", input.path("experience").asString());
    assertTrue(input.path("url").isMissingNode());
    assertTrue(input.path("id").isMissingNode());

    verify(preferences, times(1)).get(userId);
    verify(content, times(1)).detail(articleId, reader);
    verify(content, never()).detail(userId, articleId);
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
    when(callSpec.content()).thenReturn(badJson);

    var failure = assertThrows(ApiError.Failure.class, () -> service.analyse(userId, articleId));
    assertEquals(HttpStatus.BAD_GATEWAY, failure.status);
    assertEquals("Could not analyse this article. Please try again.", failure.getMessage());
  }

  @Test
  void rejectsBlankOrMalformedOutput() {
    when(callSpec.content()).thenReturn("   ");
    var blank = assertThrows(ApiError.Failure.class, () -> service.analyse(userId, articleId));
    assertEquals(HttpStatus.BAD_GATEWAY, blank.status);
    assertEquals("Could not analyse this article. Please try again.", blank.getMessage());

    when(callSpec.content()).thenReturn("not json");
    var malformed = assertThrows(ApiError.Failure.class, () -> service.analyse(userId, articleId));
    assertEquals(HttpStatus.BAD_GATEWAY, malformed.status);
    assertEquals("Could not analyse this article. Please try again.", malformed.getMessage());
  }

  @Test
  void mapsTimeoutAndRuntimeErrorsWithoutLeakingDetails() {
    when(callSpec.content()).thenThrow(new RuntimeException("boom", new SocketTimeoutException("slow")));
    var timeout = assertThrows(ApiError.Failure.class, () -> service.analyse(userId, articleId));
    assertEquals(HttpStatus.GATEWAY_TIMEOUT, timeout.status);
    assertEquals("Could not analyse this article. Please try again.", timeout.getMessage());

    reset(callSpec);
    when(callSpec.content()).thenThrow(new IllegalStateException("Ollama down"));
    var failure = assertThrows(ApiError.Failure.class, () -> service.analyse(userId, articleId));
    assertEquals(HttpStatus.BAD_GATEWAY, failure.status);
    assertEquals("Could not analyse this article. Please try again.", failure.getMessage());
  }

  @Test
  void controllerReturnsAnalysisAndPropagatesFailures() throws Exception {
    var analysisService = mock(ArticleAnalysisService.class);
    var mvc = MockMvcBuilders
        .standaloneSetup(new ContentController(content, analysisService))
        .setControllerAdvice(new ApiError())
        .build();
    var auth = new UsernamePasswordAuthenticationToken(userId, null, List.of());

    when(analysisService.analyse(userId, articleId))
        .thenReturn(new ArticleAnalysis("Summary", List.of("Java"), "Matters", "Next"));

    mvc.perform(post("/api/v1/content/" + articleId + "/analysis").principal(auth))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.summary").value("Summary"))
        .andExpect(jsonPath("$.keyConcepts[0]").value("Java"))
        .andExpect(jsonPath("$.whyItMatters").value("Matters"))
        .andExpect(jsonPath("$.whatToLearnNext").value("Next"));

    when(analysisService.analyse(userId, articleId))
        .thenThrow(new ApiError.Failure(
            HttpStatus.GATEWAY_TIMEOUT,
            "Could not analyse this article. Please try again."));

    mvc.perform(post("/api/v1/content/" + articleId + "/analysis").principal(auth))
        .andExpect(status().isGatewayTimeout())
        .andExpect(jsonPath("$.message").value("Could not analyse this article. Please try again."));
  }
}
