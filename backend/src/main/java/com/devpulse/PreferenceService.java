// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import jakarta.validation.constraints.* for use in this class.
import jakarta.validation.constraints.*;
// Import java.util.* for use in this class.
import java.util.*;
// Import org.springframework.jdbc.core.JdbcTemplate for use in this class.
import org.springframework.jdbc.core.JdbcTemplate;
// Import org.springframework.stereotype.Service for use in this class.
import org.springframework.stereotype.Service;
// Import org.springframework.transaction.annotation.Transactional for use in this class.
import org.springframework.transaction.annotation.Transactional;

/**
 * Maps user settings, selected technologies, priorities, and keywords to a preference DTO.
 * Replacement writes are transactional, so invalid topics cannot leave partial settings.
 * Related technologies are metadata links used by RelevanceService for discovery scoring.
 */
// Register this class as a Spring-managed business service.
@Service
// Define PreferenceService and its dependencies and operations.
public class PreferenceService {

  // Validation restricts list sizes and allowed modes; names are checked against metadata on write.
  // Define an immutable Preferences value that carries data between layers.
  public record Preferences(
    // Validate or bind the following value using NotNull.
    @NotNull @Size(max = 100) List<@NotBlank String> technologies,
    // Validate or bind the following value using NotNull.
    @NotNull @Size(max = 100) List<String> priorityTechnologies,
    // Validate or bind the following value using Pattern.
    @Pattern(regexp = "Beginner|Intermediate|Advanced") String experience,
    // Validate or bind the following value using Pattern.
    @Pattern(regexp = "strict|related|explore") String discovery,
    // Validate or bind the following value using NotNull.
    @NotNull @Size(max = 30) List<@Size(min = 1, max = 100) String> keywords
  // Evaluate this part of the surrounding expression using the values shown here.
  ) {}

  // Keep this dependency or setting fixed for the lifetime of the service.
  private final JdbcTemplate db;

  // Define this method and its inputs for the following operation.
  public PreferenceService(JdbcTemplate db) {
    // Store the injected db dependency or setting on this instance.
    this.db = db;
  // Close the preceding block or object.
  }

  // Define this method and its inputs for the following operation.
  public Preferences get(UUID user) {
    // Calculate or store row for the following steps.
    var row = db.queryForMap(
      // Read user settings using bound parameters rather than concatenating user input.
      "SELECT discovery,experience FROM user_settings WHERE user_id=?",
      // Pass user to the surrounding call or object.
      user
    // Close the preceding argument list.
    );
    // Return the newly constructed response or object to the caller.
    return new Preferences(
      // Evaluate this part of the surrounding expression using the values shown here.
      db.queryForList(
        // Read user technology preferences using bound parameters rather than concatenating user input.
        "SELECT t.name FROM technologies t JOIN user_technology_preferences p ON p.technology_id=t.id WHERE p.user_id=? AND NOT p.paused",
        // Pass String.class to the surrounding call or object.
        String.class,
        // Pass user to the surrounding call or object.
        user
      // Close the preceding argument list.
      ),
      // Evaluate this part of the surrounding expression using the values shown here.
      db.queryForList(
        // Read user technology preferences using bound parameters rather than concatenating user input.
        "SELECT t.name FROM technologies t JOIN user_technology_preferences p ON p.technology_id=t.id WHERE p.user_id=? AND p.priority AND NOT p.paused",
        // Pass String.class to the surrounding call or object.
        String.class,
        // Pass user to the surrounding call or object.
        user
      // Close the preceding argument list.
      ),
      // Evaluate this part of the surrounding expression using the values shown here.
      (String) row.get("experience"),
      // Evaluate this part of the surrounding expression using the values shown here.
      (String) row.get("discovery"),
      // Read user keywords using bound parameters rather than concatenating user input.
      db.queryForList("SELECT keyword FROM user_keywords WHERE user_id=?", String.class, user)
    // Close the preceding argument list.
    );
  // Close the preceding block or object.
  }

  // Priorities must be selected; replace associations using bound values and deduplicate inputs.
  // Run the following operation in a database transaction; failures roll its writes back.
  @Transactional
  // Define this method and its inputs for the following operation.
  public void put(UUID user, Preferences p) {
    // Check the following condition before continuing.
    if (!p.technologies().containsAll(p.priorityTechnologies())) throw new IllegalArgumentException(
      // Supply this literal value to the surrounding call or catalogue entry.
      "Priority topics must be selected"
    // Close the preceding argument list.
    );
    // Evaluate this part of the surrounding expression using the values shown here.
    db.update(
      // Supply this literal value to the surrounding call or catalogue entry.
      "UPDATE user_settings SET discovery=?,experience=?,updated_at=now() WHERE user_id=?",
      // Evaluate this part of the surrounding expression using the values shown here.
      p.discovery(),
      // Evaluate this part of the surrounding expression using the values shown here.
      p.experience(),
      // Pass user to the surrounding call or object.
      user
    // Close the preceding argument list.
    );
    // Delete user technology preferences using bound parameters rather than concatenating user input.
    db.update("DELETE FROM user_technology_preferences WHERE user_id=?", user);
    // Process each entry in the following bounded collection or loop.
    for (String name : new HashSet<>(p.technologies())) {
      // Read technologies using bound parameters rather than concatenating user input.
      var ids = db.queryForList("SELECT id FROM technologies WHERE name=?", Long.class, name);
      // Check the following condition before continuing.
      if (ids.isEmpty()) throw new IllegalArgumentException("Unknown technology");
      // Evaluate this part of the surrounding expression using the values shown here.
      db.update(
        // Insert user technology preferences using bound parameters rather than concatenating user input.
        "INSERT INTO user_technology_preferences(user_id,technology_id,priority) VALUES (?,?,?)",
        // Pass user to the surrounding call or object.
        user,
        // Evaluate this part of the surrounding expression using the values shown here.
        ids.getFirst(),
        // Evaluate this part of the surrounding expression using the values shown here.
        p.priorityTechnologies().contains(name)
      // Close the preceding argument list.
      );
    // Close the preceding block or object.
    }
    // Delete user keywords using bound parameters rather than concatenating user input.
    db.update("DELETE FROM user_keywords WHERE user_id=?", user);
    // Process each entry in the following bounded collection or loop.
    for (String word : new HashSet<>(p.keywords()))
      // Insert user keywords using bound parameters rather than concatenating user input.
      db.update("INSERT INTO user_keywords VALUES (?,?)", user, word.strip());
  // Close the preceding block or object.
  }

  // Define this method and its inputs for the following operation.
  public List<Map<String, Object>> technologies() {
    // Return the parameterized database result to the caller.
    return db.queryForList(
      // Read technologies.
      "SELECT t.id,t.name,c.name AS category FROM technologies t JOIN technology_categories c ON c.id=t.category_id ORDER BY c.id,t.name"
    // Close the preceding argument list.
    );
  // Close the preceding block or object.
  }

  // Resolve one-hop metadata connections for selected topics; this does not change the selections.
  // Define this method and its inputs for the following operation.
  public Set<String> related(List<String> topics) {
    // Calculate or store result for the following steps.
    var result = new HashSet<String>();
    // Process each entry in the following bounded collection or loop.
    for (String name : topics)
      // Evaluate this part of the surrounding expression using the values shown here.
      result.addAll(
        // Evaluate this part of the surrounding expression using the values shown here.
        db.queryForList(
          // Read technologies using bound parameters rather than concatenating user input.
          "SELECT b.name FROM related_technologies r JOIN technologies a ON a.id=r.technology_id JOIN technologies b ON b.id=r.related_id WHERE a.name=?",
          // Pass String.class to the surrounding call or object.
          String.class,
          // Pass name to the surrounding call or object.
          name
        // Close the preceding argument list.
        )
      // Close the preceding argument list.
      );
    // Return the computed result to the caller.
    return result;
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
