package com.devpulse;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** Spring MVC serializes these four fields as JSON for React's ArticleAnalysisResult. */
public record ArticleAnalysis(
    // The service validates the trimmed answer before the controller returns it.
    @NotBlank @Size(max = 700) String summary,
    // Limit both the number of concept tags and the length of each individual label.
    @NotNull @Size(min = 1, max = 5)
    List<@NotBlank @Size(max = 80) String> keyConcepts,
    @NotBlank @Size(max = 500) String whyItMatters,
    @NotBlank @Size(max = 500) String whatToLearnNext
) {}
