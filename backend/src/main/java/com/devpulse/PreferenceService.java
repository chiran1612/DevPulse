package com.devpulse;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Maps user settings, selected technologies, priorities, and keywords to a preference DTO.
 * Persistence is delegated to PreferenceRepository; replacement writes are transactional
 * so invalid topics cannot leave partial settings. Related technologies are metadata links
 * used by RelevanceService for discovery scoring.
 */
@Service
public class PreferenceService {

  // Validation restricts list sizes and allowed modes; names are checked against metadata on write.
  public record Preferences(
      @NotNull @Size(max = 100) List<@NotBlank String> technologies,
      @NotNull @Size(max = 100) List<String> priorityTechnologies,
      @Pattern(regexp = "Beginner|Intermediate|Advanced") String experience,
      @Pattern(regexp = "strict|related|explore") String discovery,
      @NotNull @Size(max = 30) List<@Size(min = 1, max = 100) String> keywords) {
  }

  private final PreferenceRepository preferences;

  public PreferenceService(PreferenceRepository preferences) {
    this.preferences = preferences;
  }

  public Preferences get(UUID user) {
    var row = preferences.findSettings(user);
    return new Preferences(
        preferences.findSelectedTechnologies(user),
        preferences.findPriorityTechnologies(user),
        (String) row.get("experience"),
        (String) row.get("discovery"),
        preferences.findKeywords(user));
  }

  // Priorities must be selected; replace associations using bound values and deduplicate inputs.
  @Transactional
  public void put(UUID user, Preferences p) {
    if (!p.technologies().containsAll(p.priorityTechnologies())) {
      throw new IllegalArgumentException("Priority topics must be selected");
    }
    preferences.updateSettings(user, p.discovery(), p.experience());
    preferences.deleteUserTechnologies(user);
    for (String name : new HashSet<>(p.technologies())) {
      Long technologyId = preferences
          .findTechnologyIdByName(name)
          .orElseThrow(() -> new IllegalArgumentException("Unknown technology"));
      preferences.insertUserTechnology(user, technologyId, p.priorityTechnologies().contains(name));
    }
    preferences.deleteUserKeywords(user);
    for (String word : new HashSet<>(p.keywords())) {
      preferences.insertUserKeyword(user, word.strip());
    }
  }

  public List<Map<String, Object>> technologies() {
    return preferences.findAllTechnologies();
  }

  // Resolve one-hop metadata connections for selected topics; this does not change the selections.
  public Set<String> related(List<String> topics) {
    return preferences.findRelatedTechnologies(topics);
  }
}
