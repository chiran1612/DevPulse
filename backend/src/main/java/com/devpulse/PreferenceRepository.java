package com.devpulse;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Repository;

/**
 * Domain repository facade for user preferences, settings, keywords, technology
 * catalogue entries, and one-hop related technology links, backed entirely by
 * Spring Data JPA repositories.
 */
@Repository
public class PreferenceRepository {

  private final UserSettingsRepository userSettings;
  private final UserTechnologyPreferenceRepository userTechnologies;
  private final UserKeywordRepository userKeywords;
  private final TechnologyRepository technologies;

  public PreferenceRepository(
      UserSettingsRepository userSettings,
      UserTechnologyPreferenceRepository userTechnologies,
      UserKeywordRepository userKeywords,
      TechnologyRepository technologies) {
    this.userSettings = userSettings;
    this.userTechnologies = userTechnologies;
    this.userKeywords = userKeywords;
    this.technologies = technologies;
  }

  public UserSettingsEntity findSettings(UUID userId) {
    return userSettings.findById(userId).orElseThrow();
  }

  public List<String> findSelectedTechnologies(UUID userId) {
    return userTechnologies.findSelectedNames(userId);
  }

  public List<String> findPriorityTechnologies(UUID userId) {
    return userTechnologies.findPriorityNames(userId);
  }

  public List<String> findKeywords(UUID userId) {
    return userKeywords.findKeywordsByUserId(userId);
  }

  public void updateSettings(UUID userId, String discovery, String experience) {
    userSettings.updateSettings(userId, discovery, experience);
  }

  public void deleteUserTechnologies(UUID userId) {
    userTechnologies.deleteByUserId(userId);
  }

  public Optional<Long> findTechnologyIdByName(String name) {
    return technologies.findByName(name).map(t -> t.id);
  }

  public void insertUserTechnology(UUID userId, Long technologyId, boolean priority) {
    userTechnologies.save(new UserTechnologyPreferenceEntity(userId, technologyId, priority, false));
  }

  public void seedDefaultPreferences(
      UUID userId,
      List<String> technologyNames,
      String priorityTechnology) {
    for (String name : technologyNames) {
      technologies.findByName(name).ifPresent(tech ->
          userTechnologies.save(new UserTechnologyPreferenceEntity(
              userId, tech.id, name.equals(priorityTechnology), false)));
    }
  }

  public void deleteUserKeywords(UUID userId) {
    userKeywords.deleteByUserId(userId);
  }

  public void insertUserKeyword(UUID userId, String keyword) {
    userKeywords.save(new UserKeywordEntity(userId, keyword));
  }

  public List<Map<String, Object>> findAllTechnologies() {
    return technologies.findAllWithCategory().stream()
        .<Map<String, Object>>map(v -> Map.of(
            "id", v.getId(),
            "name", v.getName(),
            "category", v.getCategory()))
        .toList();
  }

  public List<String> findAllTechnologyNames() {
    return technologies.findAllNames();
  }

  public Set<String> findRelatedTechnologies(List<String> topics) {
    if (topics.isEmpty()) {
      return Set.of();
    }
    return new HashSet<>(technologies.findRelatedNames(topics));
  }
}
