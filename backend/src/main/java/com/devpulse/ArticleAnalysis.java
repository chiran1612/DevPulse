package com.devpulse;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

/**
 * Validated four-field model output deserialized from Ollama. Persisted API responses use
 * {@link Saved}, which adds the database generation timestamp without changing the model schema.
 */
public record ArticleAnalysis(
    // The service validates the trimmed answer before persisting or returning it.
    @NotBlank @Size(max = 700) String summary,
    // Limit both the number of concept tags and the length of each individual label.
    @NotNull @Size(min = 1, max = 5)
    List<@NotBlank @Size(max = 80) String> keyConcepts,
    @NotBlank @Size(max = 500) String whyItMatters,
    @NotBlank @Size(max = 500) String whatToLearnNext
) {
  /** Spring MVC serializes these fields as JSON for React's ArticleAnalysisResult. */
  public record Saved(
      String summary,
      List<String> keyConcepts,
      String whyItMatters,
      String whatToLearnNext,
      Instant generatedAt
  ) {}
}
