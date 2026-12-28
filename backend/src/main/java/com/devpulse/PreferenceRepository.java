package com.devpulse;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Repository;

/**
 * Parameterized JDBC repository for user preferences, settings, keywords, technology
 * catalogue entries, and one-hop related technology links.
 */
@Repository
public class PreferenceRepository {

  private final DatabaseConnection db;

  public PreferenceRepository(DatabaseConnection db) {
    this.db = db;
  }

  public Map<String, Object> findSettings(UUID userId) {
    return db.queryForMap(
        "SELECT discovery,experience FROM user_settings WHERE user_id=?",
        userId);
  }

  public List<String> findSelectedTechnologies(UUID userId) {
    return db.queryForList(
        "SELECT t.name FROM technologies t JOIN user_technology_preferences p ON p.technology_id=t.id WHERE p.user_id=? AND NOT p.paused",
        String.class,
        userId);
  }

  public List<String> findPriorityTechnologies(UUID userId) {
    return db.queryForList(
        "SELECT t.name FROM technologies t JOIN user_technology_preferences p ON p.technology_id=t.id WHERE p.user_id=? AND p.priority AND NOT p.paused",
        String.class,
        userId);
  }

  public List<String> findKeywords(UUID userId) {
    return db.queryForList("SELECT keyword FROM user_keywords WHERE user_id=?", String.class, userId);
  }

  public void updateSettings(UUID userId, String discovery, String experience) {
    db.update(
        "UPDATE user_settings SET discovery=?,experience=?,updated_at=now() WHERE user_id=?",
        discovery,
        experience,
        userId);
  }

  public void deleteUserTechnologies(UUID userId) {
    db.update("DELETE FROM user_technology_preferences WHERE user_id=?", userId);
  }

  public Optional<Long> findTechnologyIdByName(String name) {
    var ids = db.queryForList("SELECT id FROM technologies WHERE name=?", Long.class, name);
    return ids.isEmpty() ? Optional.empty() : Optional.of(ids.getFirst());
  }

  public void insertUserTechnology(UUID userId, Long technologyId, boolean priority) {
    db.update(
        "INSERT INTO user_technology_preferences(user_id,technology_id,priority) VALUES (?,?,?)",
        userId,
        technologyId,
        priority);
  }

  public void seedDefaultPreferences(
      UUID userId,
      List<String> technologyNames,
      String priorityTechnology) {
    for (String name : technologyNames) {
      db.update(
          "INSERT INTO user_technology_preferences(user_id,technology_id,priority) "
              + "SELECT ?,id,? FROM technologies WHERE name=?",
          userId,
          name.equals(priorityTechnology),
          name);
    }
  }

  public void deleteUserKeywords(UUID userId) {
    db.update("DELETE FROM user_keywords WHERE user_id=?", userId);
  }

  public void insertUserKeyword(UUID userId, String keyword) {
    db.update("INSERT INTO user_keywords VALUES (?,?)", userId, keyword);
  }

  public List<Map<String, Object>> findAllTechnologies() {
    return db.queryForList(
        "SELECT t.id,t.name,c.name AS category FROM technologies t JOIN technology_categories c ON c.id=t.category_id ORDER BY c.id,t.name");
  }

  public List<String> findAllTechnologyNames() {
    return db.queryForList("SELECT name FROM technologies", String.class);
  }

  public Set<String> findRelatedTechnologies(List<String> topics) {
    var result = new HashSet<String>();
    for (String name : topics) {
      result.addAll(
          db.queryForList(
              "SELECT b.name FROM related_technologies r JOIN technologies a ON a.id=r.technology_id JOIN technologies b ON b.id=r.related_id WHERE a.name=?",
              String.class,
              name));
    }
    return result;
  }
}
