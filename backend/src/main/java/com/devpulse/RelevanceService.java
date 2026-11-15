// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import java.time.* for use in this class.
import java.time.*;
// Import java.util.* for use in this class.
import java.util.*;
// Import org.springframework.stereotype.Service for use in this class.
import org.springframework.stereotype.Service;

/**
 * Pure deterministic ranking: no network or database calls. Discovery eligibility
 * is checked before weights are added. A return value of -1 excludes an item from
 * ordinary feeds; saved/history lists deliberately retain previously chosen items.
 */
// Register this class as a Spring-managed business service.
@Service
// Define RelevanceService and its dependencies and operations.
public class RelevanceService {

  // Define this method and its inputs for the following operation.
  public double score(
    // Technology names used for matching and display.
    List<String> tags,
    // Calculate or store text for the following steps.
    String text,
    // Calculate or store date for the following steps.
    Instant date,
    // Whether the source item deserves priority attention.
    boolean important,
    // Continue the operation on PreferenceService using the shown method or property.
    PreferenceService.Preferences p,
    // Continue the surrounding expression with `Set<String> related,`.
    Set<String> related,
    // Calculate or store now for the following steps.
    Instant now
  // Continue the surrounding expression with `) {`.
  ) {
    // Calculate or store matched for the following steps.
    long matched = tags.stream().filter(p.technologies()::contains).count();
    // Calculate or store keyword for the following steps.
    boolean keyword = p
      // Continue the operation on  using the shown method or property.
      .keywords()
      // Apply stream to the preceding result to build the next value.
      .stream()
      // Continue the operation on  using the shown method or property.
      .anyMatch(k -> text.toLowerCase(Locale.ROOT).contains(k.toLowerCase(Locale.ROOT)));
    // Calculate or store nearby for the following steps.
    boolean nearby = tags.stream().anyMatch(related::contains);
    // Strict accepts direct or keyword matches; related additionally accepts one-hop topic matches.
    // Check the following condition before continuing.
    if (p.discovery().equals("strict") && matched == 0 && !keyword) return -1;
    // Check the following condition before continuing.
    if (p.discovery().equals("related") && matched == 0 && !keyword && !nearby) return -1;
    // Freshness decreases one point per whole day from 20, floored at zero.
    // Calculate or store freshness for the following steps.
    double freshness = Math.max(0, 20 - Duration.between(date, now).toDays());
    // Weights: 50/direct topic, 30/priority, 25/keyword, 10/related, 15/important, plus freshness.
    // Begin the value returned by this function.
    return (
      // Continue the surrounding expression with `matched * 50 +`.
      matched * 50 +
      // Continue the operation on tags using the shown method or property.
      tags.stream().filter(p.priorityTechnologies()::contains).count() * 30 +
      // Continue the surrounding expression with `(keyword ? 25 : 0) +`.
      (keyword ? 25 : 0) +
      // Continue the surrounding expression with `(nearby ? 10 : 0) +`.
      (nearby ? 10 : 0) +
      // Continue the surrounding expression with `(important ? 15 : 0) +`.
      (important ? 15 : 0) +
      // Pass freshness to the surrounding call or object.
      freshness
    // Close the preceding argument list.
    );
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
