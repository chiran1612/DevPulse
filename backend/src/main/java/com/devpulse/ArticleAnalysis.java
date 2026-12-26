package com.devpulse;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** Structured AI preview analysis returned together so React renders all four sections at once. */
public record ArticleAnalysis(
    @NotBlank @Size(max = 700) String summary,
    @NotNull @Size(min = 1, max = 5)
    List<@NotBlank @Size(max = 80) String> keyConcepts,
    @NotBlank @Size(max = 500) String whyItMatters,
    @NotBlank @Size(max = 500) String whatToLearnNext
) {}
