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
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.metadata.ChatGenerationMetadata;
import org.springframework.ai.chat.metadata.ChatResponseMetadata;
import org.springframework.ai.chat.metadata.DefaultUsage;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.chat.prompt.ChatOptions;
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

  private static ChatResponse chatResponse(String text, String finishReason) {
    var metadata = ChatGenerationMetadata.builder().finishReason(finishReason).build();
    var generation = new Generation(new AssistantMessage(text), metadata);
    var responseMetadata = ChatResponseMetadata.builder()
        .usage(new DefaultUsage(120, 80))
        .build();
    return new ChatResponse(List.of(generation), responseMetadata);
  }

  @Test
  void returnsValidatedAnalysisAndReusesPreferences() {
    when(callSpec.chatResponse()).thenReturn(chatResponse("""
        {
          "summary": "  Review the upgrade notes.  ",
          "keyConcepts": ["  Compatibility  ", "Spring Boot"],
          "whyItMatters": "  Your Java services may need updates.  ",
          "whatToLearnNext": "  Run tests before and after upgrading.  "
        }""", "stop"));

    var result = service.analyse(userId, articleId);

    assertEquals("Review the upgrade notes.", result.summary());
    assertEquals(List.of("Compatibility", "Spring Boot"), result.keyConcepts());
    assertEquals("Your Java services may need updates.", result.whyItMatters());
    assertEquals("Run tests before and after upgrading.", result.whatToLearnNext());

    ArgumentCaptor<String> systemCaptor = ArgumentCaptor.forClass(String.class);
    ArgumentCaptor<String> userCaptor = ArgumentCaptor.forClass(String.class);
    @SuppressWarnings("unchecked")
    ArgumentCaptor<ChatOptions.Builder<?>> optionsCaptor =
        ArgumentCaptor.forClass((Class<ChatOptions.Builder<?>>) (Class<?>) ChatOptions.Builder.class);
    verify(requestSpec).system(systemCaptor.capture());
    verify(requestSpec).user(userCaptor.capture());
    verify(requestSpec).options(optionsCaptor.capture());

    assertTrue(systemCaptor.getValue().contains("article preview"));
    OllamaChatOptions options = (OllamaChatOptions) optionsCaptor.getValue().build();
    assertEquals(ArticleAnalysisService.RESPONSE_JSON_SCHEMA, options.getFormat());
    assertEquals(ArticleAnalysisService.MAX_OUTPUT_TOKENS, options.getNumPredict());
    assertEquals(ArticleAnalysisService.ANALYSIS_TEMPERATURE, options.getTemperature());

    JsonNode input = mapper.readTree(userCaptor.getValue());
    assertEquals(article.title(), input.path("title").asString());
    assertEquals(article.description(), input.path("description").asString());
    assertEquals("Beginner", input.path("experience").asString());
    assertEquals(2, input.path("topics").size());
    assertTrue(input.path("url").isMissingNode());
    assertTrue(input.path("id").isMissingNode());

    verify(preferences, times(1)).get(userId);
    verify(content, times(1)).detail(articleId, reader);
    verify(content, never()).detail(userId, articleId);
  }

  @Test
  void trimsPromptNoiseAndFiltersUnrelatedTopics() {
    var manyFollowed = List.of("Java", "React", "Docker", "Kubernetes", "Rust", "Go");
    var broadReader = new PreferenceService.Preferences(
        manyFollowed, List.of("Java"), "Intermediate", "explore", List.of());
    String noisyDescription = "## :warning: Attention Required\n\n"
        + "<p>Intro with &#x27;quotes&#x27; and `<ViewTransition />`.</p> "
        + "Read the [release post](https://react.dev/blog/2026/09/09/react-19-3) "
        + "[#52808](https://github.com/spring-projects/spring-boot/issues/52808) "
        + "https://example.com/bare/link "
        + "detail ".repeat(400);
    var longArticle = new ContentService.Item(
        articleId,
        "Title ".repeat(50),
        noisyDescription,
        "GitHub",
        "https://github.com/example/release",
        Instant.parse("2026-01-01T00:00:00Z"),
        List.of("Spring Boot", "Java", "Java", " ", "PostgreSQL", "t5", "t6", "t7", "t8", "t9", "t10", "t11"),
        "Release",
        true,
        false,
        10.0,
        "Matched.",
        Map.of(),
        Map.of());

    when(preferences.get(userId)).thenReturn(broadReader);
    when(content.detail(articleId, broadReader)).thenReturn(longArticle);
    when(callSpec.chatResponse()).thenReturn(chatResponse("""
        {
          "summary": "Summary.",
          "keyConcepts": ["Java"],
          "whyItMatters": "Matters.",
          "whatToLearnNext": "Next."
        }""", "stop"));

    service.analyse(userId, articleId);

    ArgumentCaptor<String> userCaptor = ArgumentCaptor.forClass(String.class);
    verify(requestSpec).user(userCaptor.capture());
    JsonNode input = mapper.readTree(userCaptor.getValue());

    assertTrue(input.path("title").asString().length() <= ArticleAnalysisService.MAX_TITLE_CHARS);
    String desc = input.path("description").asString();
    assertTrue(desc.length() <= ArticleAnalysisService.MAX_DESCRIPTION_CHARS);
    assertTrue(desc.endsWith("…"));
    assertFalse(desc.contains("https://"));
    assertFalse(desc.contains(":warning:"));
    assertFalse(desc.contains("#52808"));
    assertFalse(desc.contains("<p>"));
    assertTrue(desc.contains("'quotes'"));
    assertTrue(desc.contains("<ViewTransition />"));
    assertTrue(desc.contains("release post"));
    assertEquals(ArticleAnalysisService.MAX_TAGS, input.path("tags").size());
    assertEquals(1, input.path("topics").size());
    assertEquals("Java", input.path("topics").get(0).asString());
  }

  @Test
  void rejectsTruncatedLengthFinishReason() {
    when(callSpec.chatResponse()).thenReturn(chatResponse("""
        {"summary":"Ok.","keyConcepts":["One"],"whyItMatters":"M.","whatToLearnNext":"N."}""",
        "length"));

    var failure = assertThrows(ApiError.Failure.class, () -> service.analyse(userId, articleId));
    assertEquals(HttpStatus.BAD_GATEWAY, failure.status);
    assertEquals("Could not analyse this article. Please try again.", failure.getMessage());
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
    when(callSpec.chatResponse()).thenReturn(chatResponse(badJson, "stop"));

    var failure = assertThrows(ApiError.Failure.class, () -> service.analyse(userId, articleId));
    assertEquals(HttpStatus.BAD_GATEWAY, failure.status);
    assertEquals("Could not analyse this article. Please try again.", failure.getMessage());
  }

  @Test
  void rejectsBlankOrMalformedOutput() {
    when(callSpec.chatResponse()).thenReturn(chatResponse("   ", "stop"));
    var blank = assertThrows(ApiError.Failure.class, () -> service.analyse(userId, articleId));
    assertEquals(HttpStatus.BAD_GATEWAY, blank.status);
    assertEquals("Could not analyse this article. Please try again.", blank.getMessage());

    when(callSpec.chatResponse()).thenReturn(chatResponse("not json", "stop"));
    var malformed = assertThrows(ApiError.Failure.class, () -> service.analyse(userId, articleId));
    assertEquals(HttpStatus.BAD_GATEWAY, malformed.status);
    assertEquals("Could not analyse this article. Please try again.", malformed.getMessage());
  }

  @Test
  void mapsTimeoutAndRuntimeErrorsWithoutLeakingDetails() {
    when(callSpec.chatResponse()).thenThrow(new RuntimeException("boom", new SocketTimeoutException("slow")));
    var timeout = assertThrows(ApiError.Failure.class, () -> service.analyse(userId, articleId));
    assertEquals(HttpStatus.GATEWAY_TIMEOUT, timeout.status);
    assertEquals("Could not analyse this article. Please try again.", timeout.getMessage());

    reset(callSpec);
    when(callSpec.chatResponse()).thenThrow(new IllegalStateException("Ollama down"));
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
