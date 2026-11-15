package com.devpulse;

import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Maps user settings, selected technologies, priorities, and keywords to a preference DTO.
 * Replacement writes are transactional, so invalid topics cannot leave partial settings.
 * Related technologies are metadata links used by RelevanceService for discovery scoring.
 */
@Service
public class PreferenceService {

  // Validation restricts list sizes and allowed modes; names are checked against metadata on write.
  public record Preferences(
    @NotNull @Size(max = 100) List<@NotBlank String> technologies,
    @NotNull @Size(max = 100) List<String> priorityTechnologies,
    @Pattern(regexp = "Beginner|Intermediate|Advanced") String experience,
    @Pattern(regexp = "strict|related|explore") String discovery,
    @NotNull @Size(max = 30) List<@Size(min = 1, max = 100) String> keywords
  ) {}

  private final JdbcTemplate db;

  public PreferenceService(JdbcTemplate db) {
    this.db = db;
  }

  public Preferences get(UUID user) {
    var row = db.queryForMap(
      "SELECT discovery,experience FROM user_settings WHERE user_id=?",
      user
    );
    return new Preferences(
      db.queryForList(
        "SELECT t.name FROM technologies t JOIN user_technology_preferences p ON p.technology_id=t.id WHERE p.user_id=? AND NOT p.paused",
        String.class,
        user
      ),
      db.queryForList(
        "SELECT t.name FROM technologies t JOIN user_technology_preferences p ON p.technology_id=t.id WHERE p.user_id=? AND p.priority AND NOT p.paused",
        String.class,
        user
      ),
      (String) row.get("experience"),
      (String) row.get("discovery"),
      db.queryForList("SELECT keyword FROM user_keywords WHERE user_id=?", String.class, user)
    );
  }

  // Priorities must be selected; replace associations using bound values and deduplicate inputs.
  @Transactional
  public void put(UUID user, Preferences p) {
    if (!p.technologies().containsAll(p.priorityTechnologies())) throw new IllegalArgumentException(
      "Priority topics must be selected"
    );
    db.update(
      "UPDATE user_settings SET discovery=?,experience=?,updated_at=now() WHERE user_id=?",
      p.discovery(),
      p.experience(),
      user
    );
    db.update("DELETE FROM user_technology_preferences WHERE user_id=?", user);
    for (String name : new HashSet<>(p.technologies())) {
      var ids = db.queryForList("SELECT id FROM technologies WHERE name=?", Long.class, name);
      if (ids.isEmpty()) throw new IllegalArgumentException("Unknown technology");
      db.update(
        "INSERT INTO user_technology_preferences(user_id,technology_id,priority) VALUES (?,?,?)",
        user,
        ids.getFirst(),
        p.priorityTechnologies().contains(name)
      );
    }
    db.update("DELETE FROM user_keywords WHERE user_id=?", user);
    for (String word : new HashSet<>(p.keywords()))
      db.update("INSERT INTO user_keywords VALUES (?,?)", user, word.strip());
  }

  public List<Map<String, Object>> technologies() {
    return db.queryForList(
      "SELECT t.id,t.name,c.name AS category FROM technologies t JOIN technology_categories c ON c.id=t.category_id ORDER BY c.id,t.name"
    );
  }

  // Resolve one-hop metadata connections for selected topics; this does not change the selections.
  public Set<String> related(List<String> topics) {
    var result = new HashSet<String>();
    for (String name : topics)
      result.addAll(
        db.queryForList(
          "SELECT b.name FROM related_technologies r JOIN technologies a ON a.id=r.technology_id JOIN technologies b ON b.id=r.related_id WHERE a.name=?",
          String.class,
          name
        )
      );
    return result;
  }
}
